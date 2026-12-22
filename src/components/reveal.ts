/** Als ref verwenden: holt eine neu erschienene Rückmeldung in den sichtbaren Bereich. */
export const reveal = (el: HTMLElement | null) => { el?.scrollIntoView({ block: 'nearest' }) }
