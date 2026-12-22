const Ext = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>

export const Sources = () => (
  <article className="lesson">
    <a href="#/einstellungen" className="link">Zurück</a>
    <h1>Quellen und Lizenzen</h1>
    <section><h2>Korantext</h2>
      <p>npm-Paket <Ext href="https://github.com/risan/quran-json">quran-json</Ext> 3.1.2 von Risan Bagja Pradana, Lizenz <Ext href="https://creativecommons.org/licenses/by-sa/4.0/deed.de">CC BY-SA 4.0</Ext>. Der Text (Uthmani) stammt von <Ext href="https://quranenc.com">The Noble Qur’an Encyclopedia</Ext>. Er wird unverändert angezeigt.</p></section>
    <section><h2>Grammatik, Wurzeln und Grundformen</h2>
      <p><Ext href="https://github.com/mustafa0x/quran-morphology">quran-morphology</Ext> von mustafa0x, eine bearbeitete Fassung des Quranic Arabic Corpus. Die deutschen Grammatikangaben und die Häufigkeiten sind daraus abgeleitet.</p>
      <p>Quranic Arabic Corpus (morphology, version 0.4), Copyright (C) 2011 Kais Dukes, License: GNU General Public License. Quelle: <Ext href="http://corpus.quran.com">corpus.quran.com</Ext>. Der Corpus baut auf dem geprüften Text des <Ext href="https://tanzil.net">Tanzil-Projekts</Ext> auf.</p></section>
    <section><h2>Deutsche Bedeutungen</h2>
      <p>Die mit „sinngemäß“ gekennzeichneten Texte sind eigene, sinngemäße Wiedergaben für Lernzwecke und keine anerkannte Koranübersetzung.</p></section>
    <section><h2>Schrift</h2>
      <p>„Wurzel Quran“ ist eine angepasste Fassung von <Ext href="https://github.com/aliftype/amiri">Amiri Quran</Ext> (The Amiri Project Authors, <Ext href="https://openfontlicense.org">SIL Open Font License 1.1</Ext>). Geändert ist nur, welches Zeichen für drei Tanwin-Codes gezeichnet wird.</p></section>
    <section><h2>Programm</h2>
      <p>Der Quelltext steht unter der <Ext href="https://www.gnu.org/licenses/gpl-3.0.html">GPL 3.0</Ext> oder später. Verwendet werden unter anderem React, ts-fsrs, idb, zod und Vite.</p></section>
  </article>
)
