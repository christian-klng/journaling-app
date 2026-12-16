import type { Metadata } from "next";
import Link from "next/link";
import { CONSENT_VERSION, LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Datenschutz" };

// Inhaltlich gleich mit dem Informationsschreiben, das Teilnehmende vor der Studie bekommen. Wie die
// Studie abläuft, steht nur in den Studienbedingungen. Bei inhaltlichen Änderungen CONSENT_VERSION erhöhen.
export default function PrivacyPage() {
  const { controller, dataProtectionOfficer: dpo, studyLead, supervisor, operator, supervisoryAuthority } = LEGAL;

  return (
    <>
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Datenschutzinformation</h1>
        <p className="text-muted">
          Für die Teilnahme an der Studie{LEGAL.project && ` „${LEGAL.project}“`} nach Art. 13 DSGVO.
          Fassung {CONSENT_VERSION}.
        </p>
      </header>

      <section>
        <h2>Verantwortlich</h2>
        <p>
          {controller.name}, {controller.representedBy}
          <br />
          {controller.address.join(", ")}
          <br />
          <a href={`mailto:${controller.email}`}>{controller.email}</a>
        </p>
        <p>
          Datenschutzbeauftragter: {dpo.name}, {dpo.organisation}
          <br />
          <a href={`mailto:${dpo.email}`}>{dpo.email}</a>
        </p>
        <p>
          Ansprechperson für die Studie: {studyLead.name}, {studyLead.role}
          <br />
          <a href={`mailto:${studyLead.email}`}>{studyLead.email}</a>
          {supervisor && (
            <>
              <br />
              {supervisor.role}: {supervisor.name}
            </>
          )}
        </p>
      </section>

      <section>
        <h2>Welche Daten die App verarbeitet</h2>
        <ul>
          <li>
            <strong>Benutzername:</strong> ein zufälliger Fantasiename, den die App vorschlägt. Dein
            Passwort wird nur als Hash gespeichert und ist für niemanden lesbar.
          </li>
          <li>
            <strong>Persönlicher Code:</strong> die ersten zwei Buchstaben des Vornamens deiner Mutter,
            dein Geburtsmonat und die ersten zwei Buchstaben deines Geburtsortes. Die Studienleitung
            ergänzt ihn um deine Gruppe. So lässt du dich einer Gruppe zuordnen, ohne dass jemand deinen
            Namen kennt. Für die Auswertung wird der Code entfernt.
          </li>
          <li>
            <strong>Deine Antworten:</strong> Skalenwerte, Audioaufnahmen deiner Stimme, deren
            Transkripte und die Zeitpunkte, zu denen du sie abgegeben hast.
          </li>
          <li>
            <strong>Technisch nötig:</strong> ein Cookie, das dich angemeldet hält (kein Tracking), und
            deine IP-Adresse für höchstens 15 Minuten, um das Erraten von Passwörtern zu bremsen. Bis
            eine Aufnahme hochgeladen ist, liegt sie im Speicher deines Browsers.
          </li>
        </ul>
        <p>
          Nicht gespeichert werden dein echter Name, deine E-Mail-Adresse, deine Matrikelnummer und dein
          Standort. Die App bindet keine Analyse- oder Werbedienste und keine Inhalte anderer Anbieter
          ein.
        </p>
        <p>
          Was du in deinen Aufnahmen erzählst, bestimmst du selbst. Stimme und Inhalt können Hinweise
          auf deine Person geben.
        </p>
      </section>

      <section>
        <h2>Zweck und Rechtsgrundlage</h2>
        <p>
          Die Daten dienen ausschließlich diesem Forschungsprojekt, das die Studienleitung
          wissenschaftlich auswertet. Worum es darin geht und wie die Teilnahme abläuft, steht in den{" "}
          <Link href="/studienbedingungen">Studienbedingungen</Link>. Rechtsgrundlage ist deine
          Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Sprichst du in deinen Aufnahmen von dir aus über
          Gesundheit, religiöse oder politische Überzeugungen oder andere besonders geschützte Themen,
          gilt dafür deine ausdrückliche Einwilligung (Art. 9 Abs. 2 lit. a DSGVO).
        </p>
      </section>

      <section>
        <h2>Transkription mit künstlicher Intelligenz</h2>
        <p>
          Die Aufnahmen werden mit dem Spracherkennungsmodell Whisper verschriftlicht. Dazu gehen sie
          verschlüsselt an die Cortecs GmbH in Wien. Cortecs leitet sie ausschließlich an einen dieser
          Anbieter mit Sitz in der EU weiter: Scaleway (Frankreich), OVH (Rechenzentren in Frankreich), Infercom (Rechenzentren in Deutschland) und IONOS (Deutschland). Laut Vertrag speichern diese die Aufnahmen nicht
          dauerhaft und nutzen sie nicht zum Trainieren von KI-Modellen. Die KI verschriftlicht nur;
          sie bewertet nichts und trifft keine Entscheidungen über dich. Transkripte können Fehler
          enthalten, deshalb bleibt die Aufnahme maßgeblich.
        </p>
      </section>

      <section>
        <h2>Wer die Daten erhält</h2>
        <ul>
          <li>
            Die Studienleitung und die Betreuung des Projekts. Sie hören Aufnahmen an, lesen Transkripte
            und exportieren die Daten auf Dienstgeräte der HWR. Direkt nach dem Export werden sie
            anonymisiert: Fantasiename, Code und Aufnahmen werden entfernt, Namen und andere Angaben,
            die auf dich schließen lassen, in den Transkripten geschwärzt. Ausgewertet werden nur diese
            anonymisierten Daten.
          </li>
          <li>
            {operator.name}, {operator.address.join(", ")}: betreibt die App im Auftrag der HWR
            (Auftragsverarbeitung nach Art. 28 DSGVO). Für den Support kann sie auf deine Einträge
            zugreifen, aber nur, wenn eine Störung das erfordert, und nur auf Weisung der HWR.
          </li>
          <li>Hetzner Online GmbH, Gunzenhausen: Server und Speicher in Rechenzentren in Deutschland.</li>
          <li>
            Cortecs GmbH, Wien: Transkription, wie oben beschrieben, mit Scaleway SAS (Frankreich), OVH
            GmbH (Deutschland), Infercom SCS (Luxemburg) und IONOS SE (Deutschland) als deren
            Unterauftragnehmer.
          </li>
        </ul>
        <p>
          Es werden keine Daten in Länder außerhalb der EU oder des EWR übermittelt. Ergebnisse werden
          nur anonymisiert veröffentlicht, also ohne Audio und ohne Angaben, die auf dich schließen
          lassen.
        </p>
      </section>

      <section>
        <h2>Wie lange die Daten gespeichert werden</h2>
        <p>
          Bis zum Ende des Forschungsprojekts
          {LEGAL.deleteBy ? `, spätestens bis zum ${LEGAL.deleteBy}` : ""}. Dann werden alle Daten
          gelöscht. Beendest du deine Teilnahme vorher, werden deine Daten sofort gelöscht.
        </p>
        <p>
          Damit bei einem Ausfall nichts verloren geht, gibt es Sicherungskopien: Hetzner sichert den
          Server täglich, und die Aufnahmen werden jede Nacht verschlüsselt in ein zweites
          Rechenzentrum von Hetzner in Nürnberg kopiert. Gelöschte Daten verschwinden aus diesen
          Sicherungen spätestens nach 9 Tagen. Bis dahin werden sie nur genutzt, um die App nach
          einem Ausfall wiederherzustellen.
        </p>
      </section>

      <section>
        <h2>Deine Rechte</h2>
        <p>
          Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17),
          Einschränkung der Verarbeitung (Art. 18) und Datenübertragbarkeit (Art. 20). Deine
          Einwilligung kannst du jederzeit ohne Angabe von Gründen widerrufen (Art. 7 Abs. 3). Was bis
          dahin verarbeitet wurde, bleibt rechtmäßig.
        </p>
        <p>
          Deine Einträge siehst du jederzeit in der App. Zum Widerruf öffnest du angemeldet die Seite{" "}
          <Link href="/teilnahme-beenden">„Teilnahme beenden“</Link>: Dein Konto, deine Einträge und
          Aufnahmen werden sofort gelöscht. Was bis dahin schon exportiert und anonymisiert wurde, lässt
          sich dir nicht mehr zuordnen und bleibt deshalb in der Auswertung.
        </p>
        <p>
          Für alles andere schreib der Ansprechperson für die Studie oder dem Datenschutzbeauftragten.
          Dein Fantasiename genügt; deinen echten Namen musst du nicht nennen.
        </p>
        <p>
          Du kannst dich außerdem bei einer Aufsichtsbehörde beschweren, etwa bei der{" "}
          {supervisoryAuthority.name}, {supervisoryAuthority.address.join(", ")},{" "}
          <a href={supervisoryAuthority.web}>{supervisoryAuthority.web.replace("https://", "")}</a>.
        </p>
      </section>

      <section>
        <h2>Freiwilligkeit</h2>
        <p>
          Du bist nicht verpflichtet, deine Daten bereitzustellen. Ohne Einwilligung kannst du die App
          nicht nutzen. Nachteile entstehen dir daraus nicht.
        </p>
      </section>
    </>
  );
}
