import dns from 'node:dns/promises';
import net from 'node:net';

const PRIVATE_V4_RANGES = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

function ipv4ToInt(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

export function isPrivateIp(address) {
  if (!address) return true;
  const cleaned = address.toLowerCase();

  if (cleaned.startsWith('::ffff:')) {
    return isPrivateIp(cleaned.slice(7));
  }

  if (net.isIPv4(cleaned)) {
    const ipInt = ipv4ToInt(cleaned);
    if (ipInt === null) return true;
    return PRIVATE_V4_RANGES.some(([base, bits]) => {
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
      return (ipInt & mask) === (ipv4ToInt(base) & mask);
    });
  }

  if (net.isIPv6(cleaned)) {
    return (
      cleaned === '::' ||
      cleaned === '::1' ||
      cleaned.startsWith('fc') ||
      cleaned.startsWith('fd') ||
      cleaned.startsWith('fe8') ||
      cleaned.startsWith('fe9') ||
      cleaned.startsWith('fea') ||
      cleaned.startsWith('feb')
    );
  }

  return true;
}

export function normalizeTargetUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Please enter a website URL.');
  }
  const hasAnyScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed);
  const withScheme = hasAnyScheme ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error(`Invalid URL: "${trimmed}"`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }
  return parsed;
}

export async function assertSafePublicUrl(rawUrl) {
  const parsed = normalizeTargetUrl(rawUrl);
  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error(`Blocked non-public host: "${hostname}"`);
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error(`Blocked private or loopback IP: "${hostname}"`);
    }
    return parsed.toString();
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve host "${hostname}"`);
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error(`Blocked private IP resolution for "${hostname}"`);
    }
  }
  return parsed.toString();
}
