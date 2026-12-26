/* ================================================================
   Perpustakaan Skaweb — Supabase Client Configuration (Public Keys)
   ================================================================
   Publishable key & CAPTCHA Sitekey are safe for browser clients.
   NEVER put a service_role / secret key in this file.
   ================================================================ */

(function () {
  'use strict';

  const SUPABASE_URL = 'https://gkamtftpzqmctgazotyd.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8sQpdWAVPY3bluhBuS-vKw__c1qOYzw';

  // Bot & Abuse Protection (supported natively by Supabase Auth):
  // provider: 'turnstile' (Cloudflare Turnstile, direkomendasikan) | 'hcaptcha' | ''
  // siteKey : Sitekey publik dari dashboard Turnstile/hCaptcha (Secret Key HANYA ditaruh di Supabase Dashboard)
  const CAPTCHA_CONFIG = {
    provider: 'turnstile',
    siteKey: '0x4AAAAAAHCOyyhSR02LnVf3'
  };

  window.SKAWEB_SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
    captcha: CAPTCHA_CONFIG
  };

  if (window.supabase && typeof window.supabase.createClient === 'function') {
    window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  } else {
    console.error('Supabase JS SDK belum dimuat sebelum supabase-config.js.');
  }
})();
