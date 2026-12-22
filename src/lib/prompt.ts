export const correctionPrompt = (task: string, text: string) => `Du bist ein sorgfältiger Lektor für Türkisch. Ich bin türkischer Muttersprachler und möchte meine Schriftsprache verbessern.

Aufgabe war: ${task}

Mein Text:
"""
${text.trim()}
"""

Bitte antworte auf Deutsch und so:
1. Korrigierte Fassung des ganzen Textes, meinen Stil möglichst erhalten.
2. Liste der Fehler: falsch → richtig, mit kurzer Regel nach TDK (besonders de/da, ki, mi, Zusammen- und Getrenntschreibung, Zeichensetzung).
3. Zwei bis drei Vorschläge für gehobenere Wörter oder Wendungen, jeweils mit Beispielsatz auf Türkisch.
4. Ein Satz, worauf ich beim nächsten Text achten soll.
Wenn etwas richtig ist, ändere es nicht.`
