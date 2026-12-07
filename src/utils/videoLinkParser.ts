import type { VideoPlatform } from '../types';

export interface ParsedVideoLink {
  url: string;
  platform: VideoPlatform;
  platformLabel: string;
  extractedTitle?: string;
  isValid: boolean;
}

const URL_REGEX = /https?:\/\/[^\s"'<>，。；！？、）】》]+/gi;
const BARE_DOMAIN_REGEX =
  /(?:v\.douyin\.com|www\.douyin\.com|iesdouyin\.com|b23\.tv|www\.bilibili\.com|m\.bilibili\.com|youtu\.be|www\.youtube\.com)\/[^\s"'<>，。；！？、）】》]+/gi;
const BV_CODE_REGEX = /\b(BV[0-9A-Za-z]{10})\b/;
const BRACKET_TITLE_REGEX = /【([^【】]{2,60})】/;

function stripTrailingPunctuation(raw: string): string {
  return raw.replace(/[.,!?;:)\]}>，。！？；：）］》」』]+$/g, '');
}

export function detectVideoPlatform(url: string): {
  platform: VideoPlatform;
  label: string;
} {
  const lower = url.toLowerCase();
  if (lower.includes('douyin.com') || lower.includes('iesdouyin.com')) {
    return { platform: 'douyin', label: '抖音' };
  }
  if (lower.includes('bilibili.com') || lower.includes('b23.tv')) {
    return { platform: 'bilibili', label: 'B站' };
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { platform: 'youtube', label: 'YouTube' };
  }
  return { platform: 'other', label: '外部视频' };
}

/**
 * Extracts a clean playable/openable URL from raw pasted Douyin/Bilibili share snippets,
 * bare BV codes, or direct links.
 */
export function parseVideoShareInput(rawInput: string): ParsedVideoLink {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      url: '',
      platform: 'other',
      platformLabel: '外部视频',
      isValid: false,
    };
  }

  const titleMatch = trimmed.match(BRACKET_TITLE_REGEX);
  const extractedTitle = titleMatch ? titleMatch[1].trim() : undefined;

  // 1. Standard http(s) URL inside share text
  const urlMatches = trimmed.match(URL_REGEX);
  if (urlMatches && urlMatches.length > 0) {
    const cleanUrl = stripTrailingPunctuation(urlMatches[0]);
    const info = detectVideoPlatform(cleanUrl);
    return {
      url: cleanUrl,
      platform: info.platform,
      platformLabel: info.label,
      extractedTitle,
      isValid: true,
    };
  }

  // 2. Known short/full domains pasted without protocol
  const bareMatches = trimmed.match(BARE_DOMAIN_REGEX);
  if (bareMatches && bareMatches.length > 0) {
    const cleanUrl = 'https://' + stripTrailingPunctuation(bareMatches[0]);
    const info = detectVideoPlatform(cleanUrl);
    return {
      url: cleanUrl,
      platform: info.platform,
      platformLabel: info.label,
      extractedTitle,
      isValid: true,
    };
  }

  // 3. Bare Bilibili BV code
  const bvMatch = trimmed.match(BV_CODE_REGEX);
  if (bvMatch) {
    return {
      url: `https://www.bilibili.com/video/${bvMatch[1]}`,
      platform: 'bilibili',
      platformLabel: 'B站',
      extractedTitle,
      isValid: true,
    };
  }

  // 4. Fallback if looks like a domain
  if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/.test(trimmed) && !trimmed.includes(' ')) {
    const cleanUrl = `https://${trimmed}`;
    const info = detectVideoPlatform(cleanUrl);
    return {
      url: cleanUrl,
      platform: info.platform,
      platformLabel: info.label,
      extractedTitle,
      isValid: true,
    };
  }

  return {
    url: '',
    platform: 'other',
    platformLabel: '外部视频',
    extractedTitle,
    isValid: false,
  };
}
