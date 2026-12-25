export function formatDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    return [day, month, year].join('.');
}

export function parseDate(value: string): string | null {
    const parts = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
    if (!parts) {
        return null;
    }
    const [, day, month, year] = parts;
    const isoDate = [year, month, day].join('-');
    const date = new Date(isoDate + 'T00:00:00Z');
    if (year === '0000' || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== isoDate) {
        return null;
    }
    return isoDate;
}
