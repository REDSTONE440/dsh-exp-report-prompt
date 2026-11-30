/**
 * Host half of the Exp report prompt plugin.
 *
 * The whole feature lives in the browser half (`client.js`): it collects the
 * folder, the subject, the reference files, the process records and the report
 * template, composes the prompt text locally, and hands it to the composer.
 * Nothing crosses the Host boundary, so this entry deliberately registers no
 * service, tool, command, prompt section, or session event.
 */

/** Activate the Host half: no Host-side capability is needed. */
export function apply() {}
