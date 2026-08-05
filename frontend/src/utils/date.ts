// Calendar-date fields (dueDate, startDate) are serialized as ISO instants
// representing UTC midnight of the intended day. Reading them back through
// `new Date(...).toLocaleDateString()` re-interprets that instant in the
// viewer's timezone, which shifts the displayed day whenever the viewer is
// behind UTC. Reading the date components straight off the ISO string
// sidesteps timezone conversion entirely.
export function formatCalendarDate(iso: string): string {
    const [year, month, day] = iso.slice(0, 10).split('-');
    return `${Number(month)}/${Number(day)}/${year}`;
}

export function calendarDateKey(iso: string): string {
    return iso.slice(0, 10);
}
