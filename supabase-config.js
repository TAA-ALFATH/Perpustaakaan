/* ================================================================
   Perpustakaan Skaweb — Supabase Client Configuration (Public Keys)
   ================================================================
   Publishable key is safe for browser clients when RLS is enabled.
   NEVER put a service_role / secret key in this file.
   ================================================================ */

(function () {
  'use strict';

  const SUPABASE_URL = 'https://gkamtftpzqmctgazotyd.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8sQpdWAVPY3bluhBuS-vKw__c1qOYzw';

  window.SKAWEB_SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY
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
