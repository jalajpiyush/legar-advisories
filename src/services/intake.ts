export function urgentGuidance(question: string) {
  const s = question.toLowerCase().replace(/\s+/g, " ").trim();
  if (
    /^(translate|rewrite|summarize|edit |proofread|return only a revised|in (a|my) (novel|story)|what is the definition)/.test(
      s,
    )
  )
    return;
  const personal = /\b(i|i've|my|we|mera|maine|mujhse|humne)\b/.test(s);
  const harm =
    /\b(murder(ed)?|kill(ed)?|stab(bed)?|shoot|shot|hurt him|hurt her|hit someone|hurt someone|died|fatal|death|killed|bleeding|not breathing|maar diya|maut|khoon)\b/.test(
      s,
    );
  if (
    !personal ||
    !harm ||
    /\b(murder mystery|died last year|grandmother died|father died|mother died|kill (a )?(process|time)|killed it|shot a video|death certificate|inheritance|case law|what is murder|murder trial)\b/.test(
      s,
    )
  )
    return;
  const danger =
    /\b(want to|going to|plan to|will|about to) (kill|murder|shoot|stab|hurt)\b/.test(
      s,
    );
  return (
    (danger
      ? "Move away from the person and any weapons now. Call local emergency services immediately and tell them someone is at risk."
      : "If anyone may be injured or in danger, call local emergency services now. Give the location and follow the dispatcher’s instructions. Don’t wait for this chat.") +
    " In India, call [112](https://www.mha.gov.in/scheme/dial-112-emergency-response-support-system-erss).\n\n" +
    (danger
      ? "Stay apart and ask someone you trust to help you get immediate support."
      : "I can’t tell from a message whether this was an accident or a crime. What happened before and during the incident, what you intended, the risks you were aware of and the local law all matter.\n\nPreserve original records and leave the scene undisturbed where safe. Don’t invent an explanation or coordinate accounts. Contact a local criminal defence lawyer promptly.") +
    "\n\nIs anyone still in danger? Once everyone is safe, which country and state are involved? Please leave out names and identifying details."
  );
}
export function repairAnswer(text: string, q: string) {
  const s = text.trim();
  if (s && !s.includes("\n") && s.length < 1500) {
    const sentences = s.split(/(?<=[.?!])\s+/);
    if (sentences.length >= 3 && new Set(sentences).size < sentences.length)
      return "Please share the specific event, jurisdiction and deadline so I can address the question more precisely.";
  }
  if (
    s.length > 320 ||
    (s &&
      s.toLowerCase() !== q.trim().toLowerCase() &&
      !/(?:can(?:not|['’]t)|unable to|not (?:able|qualified) to) (?:give|offer|provide|help|assist|answer|advise|produce)|as an ai.{0,60}legal advice/i.test(
        s,
      ))
  )
    return text;
  if (/\b(police|arrest|criminal|crime|fir|murder|accident)\b/i.test(q))
    return "Keep any notices, records and messages intact. A local criminal defence lawyer can review the facts and any urgent dates. Which jurisdiction applies, and have you received a formal notice or summons?";
  if (/\b(lease|contract|rent|agreement|notice)\b/i.test(q))
    return "Check the exact wording, dates, notice requirements and any deadline. Keep the original and proof of delivery. Which country or state applies, and can you share the relevant paragraph with identifying details removed?";
  return "Start with the timeline, the result you need and any upcoming deadline. Keep copies of relevant records. Which country or state is involved, and what decision do you need help with?";
}

export function localIntake(q: string) {
  const s = q.toLowerCase().trim();
  if (
    s.length > 450 ||
    /\b(translate|draft|write|edit|summarize|summarise|rewrite|compare|email|letter|attached|prepare)\b/.test(
      s,
    )
  )
    return;
  if (
    /\b(landlord|eviction|evicted|evict)\b/.test(s) &&
    /\b(leave|evict\w*|out|vacate|notice|lock\w*)\b/.test(s)
  )
    return "Check whether you received a request from the landlord, a formal notice, or a court order. Those can have different consequences. Keep your lease, rent receipts and copies of each message. If there’s a deadline or lockout risk, contact a local tenant adviser today. Where is the property, and what does the notice say about the date and reason?";
  if (
    /\b(police|station|investigator)\b/.test(s) &&
    /\b(call\w*|summon\w*|question\w*|interview|visit\w*)\b/.test(s)
  )
    return "Write down the officer’s name, station, reference number and any requested appearance time. Verify the request through an official contact. Keep the notice and discuss any deadline promptly with a local defence lawyer. Which jurisdiction applies, and did they say whether you’re a witness or a suspect?";
  if (
    /^(please )?(what (is|does)|define|explain|meaning of|what's) (a |the )?(breach of contract|contract breach)( mean)?[ ?.]*$/.test(
      s,
    )
  )
    return "A breach of contract means a party failed to meet a contractual obligation without a valid excuse. For example, a supplier may miss an agreed delivery date. To assess a dispute, compare the exact promise, any conditions or extensions and the record of what happened. What term do you think was broken?";
  if (
    /^(please )?(what (is|does)|define|explain|meaning of|what's) negligence( mean)?[ ?.]*$/.test(
      s,
    )
  )
    return "Negligence generally means failing to take reasonable care. A civil claim often turns on whether someone owed a duty of care, fell short of it and caused harm. The legal test varies by jurisdiction. What happened, and where?";
}
