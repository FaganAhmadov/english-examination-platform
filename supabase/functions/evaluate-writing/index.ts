// supabase/functions/evaluate-writing/index.ts
// Optional AI-assisted Writing evaluation Edge Function.
// Requires AI_PROVIDER and AI_API_KEY in Supabase Edge Function Secrets (never in frontend).
// When unconfigured, returns { configured: false } so the platform gracefully falls back to manual teacher grading.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const aiProvider = Deno.env.get('AI_PROVIDER') || 'none';
    const aiApiKey = Deno.env.get('AI_API_KEY') || '';
    const aiModel = Deno.env.get('AI_MODEL') || 'gemini-2.0-flash';

    if (aiProvider === 'none' || !aiApiKey) {
      return new Response(
        JSON.stringify({
          configured: false,
          message: 'AI evaluation provider is not configured. Submission routed to manual teacher grading.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization')!;

    // Verify caller identity
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const { submissionId, attemptId } = await req.json();
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: submission, error: subErr } = await adminClient
      .from('writing_submissions')
      .select('*, writing_tasks(*)')
      .eq('id', submissionId)
      .single();

    if (subErr || !submission) {
      throw new Error('Writing submission not found');
    }

    const promptText = `You are an experienced English writing assessor. Evaluate the student's response against the IELTS-style writing task below.
Return ONLY valid JSON with keys:
- suggested_score (number 0-9 in 0.5 increments)
- criterion_scores: { task_response, coherence_cohesion, lexical_resource, grammatical_range } (numbers 0-9)
- grammar_feedback (string)
- vocabulary_feedback (string)
- strengths (array of strings)
- weaknesses (array of strings)
- recommendations (array of strings)

TASK TITLE: ${submission.writing_tasks?.title}
TASK PROMPT: ${submission.writing_tasks?.prompt}
MIN WORDS: ${submission.writing_tasks?.min_words}

STUDENT RESPONSE (${submission.word_count} words):
${submission.response_text}`;

    let parsed: Record<string, unknown> = {};

    if (aiProvider === 'gemini') {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${aiModel}:generateContent?key=${aiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      const data = await resp.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      parsed = JSON.parse(rawText);
    } else if (aiProvider === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiApiKey}`,
        },
        body: JSON.stringify({
          model: aiModel || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: promptText }],
        }),
      });
      const data = await resp.json();
      parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
    }

    const { data: saved, error: saveErr } = await adminClient
      .from('ai_evaluations')
      .insert({
        submission_id: submissionId,
        attempt_id: attemptId,
        provider: aiProvider,
        model: aiModel,
        suggested_score: Number(parsed.suggested_score) || null,
        criterion_scores: parsed.criterion_scores || {},
        grammar_feedback: String(parsed.grammar_feedback || ''),
        vocabulary_feedback: String(parsed.vocabulary_feedback || ''),
        strengths: parsed.strengths || [],
        weaknesses: parsed.weaknesses || [],
        recommendations: parsed.recommendations || [],
        raw_response: parsed,
      })
      .select()
      .single();

    if (saveErr) throw saveErr;

    return new Response(JSON.stringify({ configured: true, evaluation: saved }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
