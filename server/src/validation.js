/**
 * Validates the incoming sample API request against the documented quickstart contract.
 * Returns { valid: true, echo } or { valid: false, status, code, message, hint }.
 */
export function validateDemoRequest({ contentType, body }) {
  if (!contentType || !contentType.toLowerCase().includes('application/json')) {
    return {
      valid: false,
      status: 400,
      code: 'MISSING_JSON_CONTENT_TYPE',
      message: 'Expected Content-Type: application/json header.',
      hint: 'Include header {"Content-Type": "application/json"}.',
    };
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      status: 400,
      code: 'INVALID_BODY',
      message: 'Request body must be a JSON object.',
      hint: 'Send {"project": "firstrun", "action": "ping"}.',
    };
  }

  const missing = [];
  if (body.project !== 'firstrun') {
    missing.push('project: "firstrun"');
  }
  if (body.action !== 'ping') {
    missing.push('action: "ping"');
  }

  if (missing.length > 0) {
    return {
      valid: false,
      status: 400,
      code: 'INVALID_PAYLOAD_FIELDS',
      message: `Payload must match expected sample values (${missing.join(', ')}).`,
      hint: 'Send {"project": "firstrun", "action": "ping"}.',
    };
  }

  return {
    valid: true,
    echo: {
      project: 'firstrun',
      action: 'ping',
    },
  };
}
