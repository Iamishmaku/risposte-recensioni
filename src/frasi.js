// Archivio iniziale. Viene copiato nel database al primo avvio; poi si modifica dal pannello.
// Ogni lingua: positiva (4-5 stelle), neutra (3), negativa (1-2), ciascuna con tono formale e cordiale.
// Le frasi evitano le concordanze di genere: chi scrive può essere chiunque.
export const LINGUE = {
  it: 'Italiano', en: 'Inglese', de: 'Tedesco', fr: 'Francese', es: 'Spagnolo',
  nl: 'Olandese', pl: 'Polacco', cs: 'Ceco', sk: 'Slovacco',
};
export const TIPI = { positiva: 'Positive (4-5 stelle)', neutra: 'Neutre (3 stelle)', negativa: 'Negative (1-2 stelle)' };
export const TONI = { formale: 'Formale', cordiale: 'Cordiale' };

export const ARCHIVIO = {
  it: {
    positiva: {
      formale: [
        'Grazie mille per la sua recensione!',
        'La ringraziamo per aver condiviso la sua esperienza.',
        'Grazie per il suo feedback positivo!',
        'La ringraziamo per la sua valutazione e per la fiducia.',
        'Siamo lieti che la sua esperienza sia stata positiva. Grazie!',
        'La ringraziamo per il tempo dedicato a questa recensione. Sarà un piacere accoglierla di nuovo.',
        'Il suo apprezzamento è per noi motivo di grande soddisfazione. Grazie!',
        'Grazie per la sua gentile recensione. Speriamo di rivederla presto.',
      ],
      cordiale: [
        'Grazie per averci scelto!',
        'Grazie di cuore, ci vediamo presto!',
        'Che bello leggere recensioni così. Grazie mille!',
        'Grazie mille, ci fa davvero felici!',
        'Un grande grazie da tutti noi. A presto!',
        'Recensioni come questa ci danno la carica. Grazie!',
        'Grazie davvero, ci fa molto piacere! Vi aspettiamo.',
        'Grazie per il supporto, alla prossima!',
      ],
    },
    neutra: {
      formale: [
        'La ringraziamo per il suo riscontro. Terremo conto della sua valutazione per migliorare il nostro servizio.',
        'Grazie per aver condiviso la sua opinione. Ci farebbe piacere sapere che cosa possiamo migliorare.',
        'La ringraziamo per la sua recensione. Speriamo di poterle offrire un’esperienza migliore alla prossima occasione.',
      ],
      cordiale: [
        'Grazie per il parere sincero! Lavoriamo ogni giorno per migliorare e speriamo di rivederci presto.',
        'Grazie per la recensione! La prossima volta puntiamo alle cinque stelle.',
        'Grazie per averci dedicato un momento. Ogni suggerimento per fare meglio è benvenuto!',
      ],
    },
    negativa: {
      formale: [
        'Ci dispiace che la sua esperienza non sia stata all’altezza delle aspettative. La sua segnalazione ci aiuterà a migliorare.',
        'La ringraziamo per la segnalazione e ci scusiamo per il disagio. Faremo in modo di prestare maggiore attenzione.',
        'Siamo spiacenti di leggere la sua valutazione. Terremo conto di quanto ci ha segnalato.',
        'Prendiamo sul serio ogni osservazione. Ci dispiace per l’esperienza negativa e speriamo di avere l’occasione di rimediare.',
      ],
      cordiale: [
        'Ci dispiace davvero! Non è l’esperienza che vogliamo offrire. Faremo di tutto per migliorare.',
        'Grazie per avercelo detto, ci dispiace molto. Ne faremo tesoro per fare meglio.',
        'Ci dispiace che non sia andata bene. Speriamo di avere un’altra occasione per far cambiare idea!',
      ],
    },
  },
  en: {
    positiva: {
      formale: [
        'Thank you very much for your review.',
        'Thank you for taking the time to share your experience.',
        'We appreciate your positive feedback.',
        'We are delighted that you had a good experience. Thank you.',
        'Thank you for your kind rating. We look forward to welcoming you again.',
        'We are grateful for your review and for your trust.',
        'Your appreciation means a great deal to us. Thank you.',
        'Thank you for your feedback. It would be a pleasure to see you again.',
      ],
      cordiale: [
        'Thanks a lot, see you soon!',
        'Thank you for choosing us!',
        'You made our day. Thank you!',
        'Thanks so much, this means a lot!',
        'A big thank you from all of us!',
        'So happy to hear that. Thanks!',
        'Thanks for the support, see you next time!',
        'Reviews like this keep us going. Thank you!',
      ],
    },
    neutra: {
      formale: [
        'Thank you for your feedback. We will take it into account to improve our service.',
        'Thank you for sharing your opinion. We would be glad to know what we could do better.',
        'We appreciate your review and hope to offer you a better experience next time.',
      ],
      cordiale: [
        'Thanks for your honest feedback! We work every day to get better and hope to see you again.',
        'Thanks for the review! Next time we are aiming for five stars.',
        'Thanks for taking a moment to rate us. Any tip on how to improve is welcome!',
      ],
    },
    negativa: {
      formale: [
        'We are sorry that your experience did not meet your expectations. Your comments will help us improve.',
        'Thank you for letting us know, and we apologise for the inconvenience. We will take greater care in future.',
        'We are sorry to read your review. We will bear your comments in mind.',
        'We take every comment seriously. We regret your negative experience and hope for the chance to make it right.',
      ],
      cordiale: [
        'We are really sorry! This is not the experience we want to offer. We will do our best to improve.',
        'Thanks for telling us, and we are very sorry. We will learn from this and do better.',
        'Sorry it did not go well. We hope you will give us another chance!',
      ],
    },
  },
  de: {
    positiva: {
      formale: [
        'Vielen Dank für Ihre Bewertung!',
        'Wir danken Ihnen, dass Sie Ihre Erfahrung geteilt haben.',
        'Vielen Dank für Ihr positives Feedback.',
        'Es freut uns sehr, dass Sie eine gute Erfahrung gemacht haben. Vielen Dank!',
        'Herzlichen Dank für Ihre freundliche Bewertung. Wir freuen uns auf Ihren nächsten Besuch.',
        'Wir danken Ihnen für Ihre Bewertung und Ihr Vertrauen.',
        'Ihre Anerkennung bedeutet uns sehr viel. Vielen Dank.',
        'Danke, dass Sie sich die Zeit für eine Bewertung genommen haben. Wir würden uns freuen, Sie wieder zu begrüßen.',
      ],
      cordiale: [
        'Vielen Dank und bis bald!',
        'Danke, dass ihr euch für uns entschieden habt!',
        'Das freut uns riesig. Danke!',
        'Herzlichen Dank, das bedeutet uns viel!',
        'Ein großes Dankeschön von uns allen!',
        'So etwas lesen wir gerne. Vielen Dank!',
        'Danke für die Unterstützung, bis zum nächsten Mal!',
        'Solche Bewertungen motivieren uns. Danke!',
      ],
    },
    neutra: {
      formale: [
        'Vielen Dank für Ihre Rückmeldung. Wir werden sie nutzen, um unseren Service zu verbessern.',
        'Danke, dass Sie Ihre Meinung mit uns teilen. Wir würden gerne erfahren, was wir besser machen können.',
        'Vielen Dank für Ihre Bewertung. Wir hoffen, Ihnen beim nächsten Mal ein besseres Erlebnis bieten zu können.',
      ],
      cordiale: [
        'Danke für die ehrliche Rückmeldung! Wir arbeiten jeden Tag daran, besser zu werden, und freuen uns auf ein Wiedersehen.',
        'Danke für die Bewertung! Beim nächsten Mal wollen wir die fünf Sterne schaffen.',
        'Danke, dass ihr euch kurz Zeit genommen habt. Verbesserungsvorschläge sind immer willkommen!',
      ],
    },
    negativa: {
      formale: [
        'Es tut uns leid, dass Ihre Erfahrung nicht Ihren Erwartungen entsprochen hat. Ihre Rückmeldung hilft uns, besser zu werden.',
        'Vielen Dank für Ihren Hinweis. Wir entschuldigen uns für die Unannehmlichkeiten und werden künftig besser darauf achten.',
        'Wir bedauern Ihre Bewertung sehr. Wir werden uns Ihre Anmerkungen zu Herzen nehmen.',
        'Wir nehmen jede Rückmeldung ernst. Ihre negative Erfahrung tut uns leid, und wir hoffen, es wiedergutmachen zu können.',
      ],
      cordiale: [
        'Das tut uns wirklich leid! So soll ein Besuch bei uns nicht sein. Wir geben unser Bestes, um es besser zu machen.',
        'Danke für die offenen Worte, es tut uns sehr leid. Wir nehmen uns das zu Herzen und machen es besser.',
        'Schade, dass es nicht gepasst hat. Wir hoffen auf eine zweite Chance!',
      ],
    },
  },
  fr: {
    positiva: {
      formale: ['Merci beaucoup pour votre avis !', 'Nous vous remercions d’avoir partagé votre expérience.', 'Merci pour votre retour positif.', 'Nous vous remercions de votre confiance et espérons vous revoir bientôt.'],
      cordiale: ['Merci de nous avoir choisis !', 'Un grand merci, cela nous touche beaucoup !', 'Merci beaucoup et à bientôt !', 'Quel plaisir de lire cela. Merci !'],
    },
    neutra: {
      formale: ['Nous vous remercions de votre retour. Nous en tiendrons compte pour améliorer notre service.', 'Merci d’avoir partagé votre avis. Nous aimerions savoir ce que nous pouvons améliorer.'],
      cordiale: ['Merci pour votre avis sincère ! Nous faisons tout pour nous améliorer et espérons vous revoir.', 'Merci pour votre avis ! La prochaine fois, nous visons les cinq étoiles.'],
    },
    negativa: {
      formale: ['Nous sommes désolés que votre expérience n’ait pas répondu à vos attentes. Votre retour nous aidera à nous améliorer.', 'Merci de nous l’avoir signalé. Nous vous prions de nous excuser et serons plus attentifs à l’avenir.'],
      cordiale: ['Nous sommes vraiment désolés ! Ce n’est pas l’expérience que nous voulons offrir. Nous ferons tout pour nous améliorer.', 'Désolés que cela ne se soit pas bien passé. Nous espérons avoir une seconde chance !'],
    },
  },
  es: {
    positiva: {
      formale: ['¡Muchas gracias por su reseña!', 'Le agradecemos que haya compartido su experiencia.', 'Gracias por su valoración positiva.', 'Le agradecemos su confianza y esperamos volver a verle pronto.'],
      cordiale: ['¡Gracias por elegirnos!', '¡Muchas gracias, nos hace mucha ilusión!', '¡Mil gracias y hasta pronto!', '¡Qué alegría leer esto! Gracias.'],
    },
    neutra: {
      formale: ['Le agradecemos su opinión. La tendremos en cuenta para mejorar nuestro servicio.', 'Gracias por compartir su opinión. Nos gustaría saber qué podemos mejorar.'],
      cordiale: ['¡Gracias por la sinceridad! Trabajamos cada día para mejorar y esperamos verte de nuevo.', '¡Gracias por la reseña! La próxima vez vamos a por las cinco estrellas.'],
    },
    negativa: {
      formale: ['Lamentamos que su experiencia no haya estado a la altura de sus expectativas. Sus comentarios nos ayudarán a mejorar.', 'Gracias por avisarnos. Le pedimos disculpas por las molestias y pondremos más atención en el futuro.'],
      cordiale: ['¡Lo sentimos mucho! No es la experiencia que queremos ofrecer. Haremos todo lo posible por mejorar.', 'Sentimos que no haya ido bien. ¡Esperamos tener otra oportunidad!'],
    },
  },
  nl: {
    positiva: {
      formale: ['Hartelijk dank voor uw beoordeling!', 'Wij danken u voor het delen van uw ervaring.', 'Dank u wel voor uw positieve feedback.', 'Wij danken u voor uw vertrouwen en zien u graag terug.'],
      cordiale: ['Bedankt dat jullie voor ons hebben gekozen!', 'Heel erg bedankt, dat doet ons goed!', 'Dank je wel en tot snel!', 'Wat leuk om te lezen. Bedankt!'],
    },
    neutra: {
      formale: ['Dank u voor uw reactie. Wij gebruiken deze om onze service te verbeteren.', 'Dank u voor het delen van uw mening. Wij horen graag wat wij beter kunnen doen.'],
      cordiale: ['Bedankt voor de eerlijke feedback! We werken elke dag aan verbetering en zien je graag terug.', 'Bedankt voor de review! De volgende keer gaan we voor vijf sterren.'],
    },
    negativa: {
      formale: ['Het spijt ons dat uw ervaring niet aan uw verwachtingen voldeed. Uw reactie helpt ons te verbeteren.', 'Dank u voor uw melding. Onze excuses voor het ongemak; wij zullen hier in het vervolg beter op letten.'],
      cordiale: ['Het spijt ons echt! Dit is niet de ervaring die we willen bieden. We doen ons best om het beter te doen.', 'Jammer dat het niet goed ging. We hopen op een tweede kans!'],
    },
  },
  pl: {
    positiva: {
      formale: ['Bardzo dziękujemy za Państwa opinię!', 'Dziękujemy za podzielenie się swoimi wrażeniami.', 'Dziękujemy za pozytywną opinię.', 'Dziękujemy za zaufanie i zapraszamy ponownie.'],
      cordiale: ['Dziękujemy za wybór naszego lokalu!', 'Wielkie dzięki, to dla nas dużo znaczy!', 'Bardzo dziękujemy i do zobaczenia!', 'Miło to czytać. Dziękujemy!'],
    },
    neutra: {
      formale: ['Dziękujemy za opinię. Weźmiemy ją pod uwagę, aby poprawić naszą obsługę.', 'Dziękujemy za podzielenie się opinią. Chętnie dowiemy się, co możemy poprawić.'],
      cordiale: ['Dziękujemy za szczerą opinię! Codziennie staramy się być lepsi i zapraszamy ponownie.', 'Dziękujemy za opinię! Następnym razem celujemy w pięć gwiazdek.'],
    },
    negativa: {
      formale: ['Przykro nam, że wizyta nie spełniła Państwa oczekiwań. Państwa uwagi pomogą nam się poprawić.', 'Dziękujemy za zgłoszenie i przepraszamy za niedogodności. W przyszłości będziemy bardziej uważni.'],
      cordiale: ['Bardzo nam przykro! Nie tak powinna wyglądać wizyta u nas. Zrobimy wszystko, żeby było lepiej.', 'Szkoda, że się nie udało. Mamy nadzieję na drugą szansę!'],
    },
  },
  cs: {
    positiva: {
      formale: ['Mnohokrát děkujeme za Vaši recenzi!', 'Děkujeme, že jste se podělili o svou zkušenost.', 'Děkujeme za Vaše pozitivní hodnocení.', 'Děkujeme za důvěru a těšíme se na Vaši další návštěvu.'],
      cordiale: ['Děkujeme, že jste si vybrali právě nás!', 'Velké díky, moc si toho vážíme!', 'Moc děkujeme a brzy na viděnou!', 'To se krásně čte. Děkujeme!'],
    },
    neutra: {
      formale: ['Děkujeme za zpětnou vazbu. Využijeme ji ke zlepšení našich služeb.', 'Děkujeme za Váš názor. Rádi bychom věděli, co můžeme zlepšit.'],
      cordiale: ['Díky za upřímný názor! Každý den se snažíme zlepšovat a těšíme se na příští návštěvu.', 'Díky za recenzi! Příště míříme na pět hvězdiček.'],
    },
    negativa: {
      formale: ['Mrzí nás, že návštěva nesplnila Vaše očekávání. Vaše připomínky nám pomohou se zlepšit.', 'Děkujeme za upozornění a omlouváme se za nepříjemnosti. Příště si dáme větší pozor.'],
      cordiale: ['Moc nás to mrzí! Takhle návštěva u nás vypadat nemá. Uděláme všechno pro to, abychom se zlepšili.', 'Škoda, že se to nepovedlo. Doufáme v druhou šanci!'],
    },
  },
  sk: {
    positiva: {
      formale: ['Veľmi pekne ďakujeme za Vašu recenziu!', 'Ďakujeme, že ste sa podelili o svoju skúsenosť.', 'Ďakujeme za Vaše pozitívne hodnotenie.', 'Ďakujeme za dôveru a tešíme sa na Vašu ďalšiu návštevu.'],
      cordiale: ['Ďakujeme, že ste si vybrali práve nás!', 'Veľká vďaka, veľmi si to vážime!', 'Veľmi pekne ďakujeme a do skorého videnia!', 'To sa krásne číta. Ďakujeme!'],
    },
    neutra: {
      formale: ['Ďakujeme za spätnú väzbu. Využijeme ju na zlepšenie našich služieb.', 'Ďakujeme za Váš názor. Radi by sme vedeli, čo môžeme zlepšiť.'],
      cordiale: ['Ďakujeme za úprimný názor! Každý deň sa snažíme zlepšovať a tešíme sa na ďalšiu návštevu.', 'Ďakujeme za recenziu! Nabudúce mierime na päť hviezdičiek.'],
    },
    negativa: {
      formale: ['Mrzí nás, že návšteva nesplnila Vaše očakávania. Vaše pripomienky nám pomôžu zlepšiť sa.', 'Ďakujeme za upozornenie a ospravedlňujeme sa za nepríjemnosti. Nabudúce si dáme väčší pozor.'],
      cordiale: ['Veľmi nás to mrzí! Takto návšteva u nás vyzerať nemá. Urobíme všetko pre to, aby sme sa zlepšili.', 'Škoda, že to nevyšlo. Dúfame v druhú šancu!'],
    },
  },
};

// Testi della prima versione poi riscritti (niente inviti a contattare né riferimenti a un team):
// nel database vengono aggiornati solo se sono ancora identici. Cambiando ancora l'archivio, aumentare REVISIONE.
export const REVISIONE = '1';
export const SOSTITUITE = {
  'it-positiva-cordiale-4': "Grazie mille! Tutto il nostro team ne è felice.",
  'it-negativa-formale-1': "Ci dispiace che la sua esperienza non sia stata all’altezza delle aspettative. La invitiamo a contattarci direttamente per approfondire l’accaduto.",
  'it-negativa-formale-2': "La ringraziamo per la segnalazione e ci scusiamo per il disagio. Verificheremo quanto accaduto con il nostro personale.",
  'it-negativa-formale-3': "Siamo spiacenti di leggere la sua valutazione. Se lo desidera, ci contatti: vorremmo capire meglio che cosa non ha funzionato.",
  'it-negativa-cordiale-1': "Ci dispiace davvero! Non è l’esperienza che vogliamo offrire. Ci piacerebbe parlarne di persona.",
  'it-negativa-cordiale-2': "Grazie per avercelo detto, ci dispiace molto. Ne parleremo con tutto il team per fare meglio.",
  'en-positiva-cordiale-4': "Thanks so much from the whole team!",
  'en-negativa-formale-1': "We are sorry that your experience did not meet your expectations. Please contact us directly so that we can look into it.",
  'en-negativa-formale-2': "Thank you for letting us know, and we apologise for the inconvenience. We will review what happened with our staff.",
  'en-negativa-formale-3': "We are sorry to read your review. If you wish, please get in touch: we would like to understand what went wrong.",
  'en-negativa-cordiale-1': "We are really sorry! This is not the experience we want to offer. We would love to talk it over.",
  'en-negativa-cordiale-2': "Thanks for telling us, and we are very sorry. We will talk about it as a team and do better.",
  'de-positiva-cordiale-4': "Herzlichen Dank vom ganzen Team!",
  'de-negativa-formale-1': "Es tut uns leid, dass Ihre Erfahrung nicht Ihren Erwartungen entsprochen hat. Bitte kontaktieren Sie uns direkt, damit wir der Sache nachgehen können.",
  'de-negativa-formale-2': "Vielen Dank für Ihren Hinweis. Wir entschuldigen uns für die Unannehmlichkeiten und werden den Vorfall mit unserem Personal besprechen.",
  'de-negativa-formale-3': "Wir bedauern Ihre Bewertung sehr. Kontaktieren Sie uns gerne: Wir möchten verstehen, was nicht gut gelaufen ist.",
  'de-negativa-cordiale-1': "Das tut uns wirklich leid! So soll ein Besuch bei uns nicht sein. Wir würden gerne persönlich darüber sprechen.",
  'de-negativa-cordiale-2': "Danke für die offenen Worte, es tut uns sehr leid. Wir besprechen das im Team und machen es besser.",
  'fr-positiva-cordiale-2': "Un grand merci de toute l’équipe !",
  'fr-negativa-formale-1': "Nous sommes désolés que votre expérience n’ait pas répondu à vos attentes. N’hésitez pas à nous contacter directement.",
  'fr-negativa-formale-2': "Merci de nous l’avoir signalé. Nous vous prions de nous excuser et allons examiner la situation avec notre équipe.",
  'fr-negativa-cordiale-1': "Nous sommes vraiment désolés ! Ce n’est pas l’expérience que nous voulons offrir. Parlons-en de vive voix.",
  'es-positiva-cordiale-2': "¡Muchas gracias de parte de todo el equipo!",
  'es-negativa-formale-1': "Lamentamos que su experiencia no haya estado a la altura de sus expectativas. Le invitamos a contactarnos directamente.",
  'es-negativa-formale-2': "Gracias por avisarnos. Le pedimos disculpas por las molestias y revisaremos lo ocurrido con nuestro personal.",
  'es-negativa-cordiale-1': "¡Lo sentimos mucho! No es la experiencia que queremos ofrecer. Nos gustaría hablarlo en persona.",
  'nl-positiva-cordiale-2': "Heel erg bedankt namens het hele team!",
  'nl-negativa-formale-1': "Het spijt ons dat uw ervaring niet aan uw verwachtingen voldeed. Neem gerust rechtstreeks contact met ons op.",
  'nl-negativa-formale-2': "Dank u voor uw melding. Onze excuses voor het ongemak; wij bespreken dit met ons personeel.",
  'nl-negativa-cordiale-1': "Het spijt ons echt! Dit is niet de ervaring die we willen bieden. We praten er graag over.",
  'pl-positiva-cordiale-2': "Wielkie dzięki od całego zespołu!",
  'pl-negativa-formale-1': "Przykro nam, że wizyta nie spełniła Państwa oczekiwań. Prosimy o bezpośredni kontakt.",
  'pl-negativa-formale-2': "Dziękujemy za zgłoszenie i przepraszamy za niedogodności. Omówimy tę sytuację z naszym personelem.",
  'pl-negativa-cordiale-1': "Bardzo nam przykro! Nie tak powinna wyglądać wizyta u nas. Chętnie o tym porozmawiamy.",
  'cs-positiva-cordiale-2': "Velké díky od celého týmu!",
  'cs-negativa-formale-1': "Mrzí nás, že návštěva nesplnila Vaše očekávání. Kontaktujte nás prosím přímo.",
  'cs-negativa-formale-2': "Děkujeme za upozornění a omlouváme se za nepříjemnosti. Situaci probereme s naším personálem.",
  'cs-negativa-cordiale-1': "Moc nás to mrzí! Takhle návštěva u nás vypadat nemá. Rádi si o tom promluvíme.",
  'sk-positiva-cordiale-2': "Veľká vďaka od celého tímu!",
  'sk-negativa-formale-1': "Mrzí nás, že návšteva nesplnila Vaše očakávania. Kontaktujte nás, prosím, priamo.",
  'sk-negativa-formale-2': "Ďakujeme za upozornenie a ospravedlňujeme sa za nepríjemnosti. Situáciu preberieme s naším personálom.",
  'sk-negativa-cordiale-1': "Veľmi nás to mrzí! Takto návšteva u nás vyzerať nemá. Radi sa o tom porozprávame.",
};
