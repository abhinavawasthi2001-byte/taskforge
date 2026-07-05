import { UAParser } from 'ua-parser-js';

export interface DeviceInfo {
  browser: string;
  os: string;
}

/**
 * Extracts human-readable browser/OS names from a User-Agent header for
 * the session list. Location stays "Unknown" until a geo-IP provider is
 * wired in (the Session model already stores it).
 */
export function parseDeviceInfo(userAgent: string): DeviceInfo {
  if (!userAgent) {
    return { browser: 'Unknown', os: 'Unknown' };
  }

  const parsed = UAParser(userAgent);
  const browser = [parsed.browser.name, parsed.browser.major].filter(Boolean).join(' ');
  const os = [parsed.os.name, parsed.os.version].filter(Boolean).join(' ');

  return { browser: browser || 'Unknown', os: os || 'Unknown' };
}
