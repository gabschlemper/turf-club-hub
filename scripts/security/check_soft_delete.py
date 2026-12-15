"""Run after lovable auth-session --json --self from /tmp/browser/<task>/.

SOFT_DELETE_FOREIGN_EVENT_ID must identify a temporary event created for this
check in a different club. The caller must not be a super administrator.
The fixture owner must soft-delete that foreign fixture after the check.
"""
import asyncio
import os
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context


async def main():
    foreign_id = os.environ['SOFT_DELETE_FOREIGN_EVENT_ID']
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={"width": 1280, "height": 1800})
        page = await context.new_page()
        page.on('pageerror', lambda error: print('PAGEERROR:', error))
        page.on('console', lambda message: message.type == 'error' and print('CONSOLE ERROR:', message.text))
        try:
            await page.goto('http://localhost:8080', wait_until='domcontentloaded')
            await expect(page.get_by_role('button', name='Eventos', exact=True)).to_be_visible()
            outcome = await page.evaluate('''async (foreignId) => {
                const { supabase } = await import('/src/integrations/supabase/client.ts');
                const assert = (condition, name) => { if (!condition) throw new Error(name); };
                const { data: { user } } = await supabase.auth.getUser();
                assert(user, 'Signed-in account required');
                const { data: role, error: roleError } = await supabase.from('user_roles')
                  .select('role,club_id').eq('user_id', user.id).single();
                assert(!roleError && ['admin', 'club_admin'].includes(role.role), 'Club admin required');
                const { data: event, error: createError } = await supabase.from('events').insert({
                    name: 'Temporary soft-delete security regression', event_type: 'social',
                    start_datetime: '2020-01-01T12:00:00Z', end_datetime: '2020-01-01T13:00:00Z',
                    location: 'Security test', gender: 'both', club_id: role.club_id
                }).select('id').single();
                assert(!createError && event, 'Own fixture creation failed');
                try {
                    const anon = await fetch(`${supabase.supabaseUrl}/rest/v1/rpc/soft_delete`, {
                        method: 'POST', headers: { apikey: supabase.supabaseKey,
                          Authorization: `Bearer ${supabase.supabaseKey}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify({ p_table_name: 'events', p_record_id: event.id })
                    });
                    assert(!anon.ok, 'Anonymous caller must be denied');
                    const invalid = await supabase.rpc('soft_delete', {
                        p_table_name: 'events; UPDATE public.events SET deleted_at=now()', p_record_id: event.id
                    });
                    assert(invalid.error?.code === '22023', 'Invalid table must be rejected');
                    const foreign = await supabase.rpc('soft_delete', { p_table_name: 'events', p_record_id: foreignId });
                    assert(!foreign.error && foreign.data === false, 'Foreign club deletion must affect no rows');
                    const own = await supabase.rpc('soft_delete', { p_table_name: 'events', p_record_id: event.id });
                    assert(!own.error && own.data === true, 'Own club deletion must succeed');
                    const { data: stored, error: readError } = await supabase.from('events')
                      .select('deleted_at').eq('id', event.id).single();
                    assert(!readError && stored.deleted_at, 'Soft-deleted fixture must remain stored');
                    const repeat = await supabase.rpc('soft_delete', { p_table_name: 'events', p_record_id: event.id });
                    assert(!repeat.error && repeat.data === false, 'Repeated deletion must return false');
                    return 'Passed: anonymous denial, invalid table, foreign club isolation, own club deletion, preserved record, repeated deletion';
                } finally {
                    const { error } = await supabase.from('events').update({ deleted_at: new Date().toISOString() }).eq('id', event.id);
                    assert(!error, 'Own fixture cleanup failed');
                }
            }''', foreign_id)
            print(outcome)
        except Exception:
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(Path(__file__).parent / 'failure.png'))
            raise
        finally:
            await browser.close()


if __name__ == '__main__':
    asyncio.run(main())