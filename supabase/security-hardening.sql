-- Internal database event trigger; application clients do not need to execute it.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
