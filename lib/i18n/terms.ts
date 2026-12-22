import type { Locale } from './config';
import type { LegalDoc } from '@/lib/legal';

/** Website-use terms; project-specific commercial terms belong in the agreed offer. */
export const terms: Record<Locale, LegalDoc> = {
  bg: { title: 'Условия за ползване', updatedLabel: 'Актуализирано: 22.12.2026', sections: [
    { heading: 'За сайта', body: ['Сайтът Devixa се управлява от Creative Solutions 88 EOOD. Данните за контакт и регистрация са посочени в импресума.'] },
    { heading: 'Информация и запитвания', body: ['Информацията и ориентировъчните цени на сайта служат за обща информация. Изпращането на запитване не сключва договор. Обхватът, цената, сроковете и другите условия на конкретен проект се определят в отделна оферта или договор.'] },
    { heading: 'Съдържание и права', body: ['Текстовете, дизайнът и останалото съдържание на сайта са защитени съгласно приложимото право. Използването им извън разрешеното от закона изисква съгласие на носителя на правата.'] },
    { heading: 'Лични данни', body: ['Информация за обработването на лични данни и за вашите права е предоставена в политиката за поверителност.'] },
    { heading: 'Контакт', body: ['За въпроси относно сайта и услугите: office@devixa.de.'] },
  ] },
  en: { title: 'Terms of use', updatedLabel: 'Last updated: 22 December 2026', sections: [
    { heading: 'About this website', body: ['The Devixa website is operated by Creative Solutions 88 EOOD. Contact and registration details are provided in the legal notice.'] },
    { heading: 'Information and enquiries', body: ['Information and indicative prices on this website are provided for general information. Sending an enquiry does not itself conclude a contract. The scope, price, schedule and other terms of a project are set out in a separate offer or agreement.'] },
    { heading: 'Content and rights', body: ['The text, design and other content of this website are protected under applicable law. Uses beyond those permitted by law require the rights holder’s consent.'] },
    { heading: 'Personal data', body: ['Information about personal data processing and your rights is available in the privacy policy.'] },
    { heading: 'Contact', body: ['For questions about the website and services: office@devixa.de.'] },
  ] },
  de: { title: 'Nutzungsbedingungen', updatedLabel: 'Stand: 22. Dezember 2026', sections: [
    { heading: 'Über diese Website', body: ['Die Website Devixa wird von Creative Solutions 88 EOOD betrieben. Kontakt- und Registrierungsdaten finden Sie im Impressum.'] },
    { heading: 'Informationen und Anfragen', body: ['Die Informationen und Richtpreise auf dieser Website dienen der allgemeinen Information. Das Absenden einer Anfrage führt allein noch nicht zum Vertragsschluss. Umfang, Preis, Zeitplan und weitere Bedingungen eines Projekts werden in einem gesonderten Angebot oder Vertrag festgelegt.'] },
    { heading: 'Inhalte und Rechte', body: ['Texte, Gestaltung und sonstige Inhalte dieser Website sind nach geltendem Recht geschützt. Eine über die gesetzlich erlaubte Nutzung hinausgehende Verwendung bedarf der Zustimmung des Rechteinhabers.'] },
    { heading: 'Personenbezogene Daten', body: ['Informationen zur Verarbeitung personenbezogener Daten und zu Ihren Rechten finden Sie in der Datenschutzerklärung.'] },
    { heading: 'Kontakt', body: ['Bei Fragen zur Website und zu den Dienstleistungen: office@devixa.de.'] },
  ] },
};
