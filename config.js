/* =====================================================================
   Astha & Neel: site configuration
   ---------------------------------------------------------------------
   Everything you'd want to edit lives here: RSVP endpoint, events,
   gallery. Guests live in guests.json.
   ===================================================================== */

window.WEDDING = {
  /* Paste your Google Apps Script web-app URL here (see README.md).
     Leave empty to run in demo mode (form works, nothing is saved). */
  RSVP_ENDPOINT: "https://script.google.com/macros/s/AKfycbzztgkF7WjgXyfJexQi5cI7cVMVQJ5Ni0IM9eZWR83cFt_q5mTV2LIaehfVtPwFrbJ2Nw/exec",

  /* Optional: WhatsApp number (country code, digits only, e.g. "919812345678").
     Used as a fallback link if an RSVP fails to send. Leave empty to hide. */
  CONTACT_WHATSAPP: "",

  RSVP_BY: "13 January 2027",

  COUPLE: { one: "Astha", two: "Neel" },

  /* Background music: a floating button plays these in order, then loops.
     Browsers only allow sound after a tap, so nothing plays until the guest taps it. */
  MUSIC: [
    { src: "audio/sajna-tere-liye.mp3", title: "Sajna Tere Liye" },
    { src: "audio/dhol.mp3", title: "Dhol" },
    { src: "audio/veer-suruli.mp3", title: "Veer Suruli" }
  ],

  /* Everyone's countdown points at the wedding ceremony (Hastmelap). */
  COUNTDOWN: { date: "2027-01-16", time: "12:30", label: "Counting down to the big day" },

  /* Hero photo. Drop a file at this path; a placeholder shows until you do. */
  HERO_PHOTO: "images/couple.jpg",

  /* ------------------------------------------------------------------
     Greeting copy per group. {name} is replaced with the guest's name.
     "custom" is used when a guest has an events override.
     "guest" is used when there's no valid invite code.
     ------------------------------------------------------------------ */
  GREETINGS: {
    sangeet: {
      title: "Hey {name}!",
      body: "First wedding in our group. Finally, we dance. You're on the Sangeet list, and that's the night that matters most (don't tell the pandits)."
    },
    wedding: {
      title: "Hey {name}!",
      body: "Dance with us Friday night, watch us actually get married on Saturday, then celebrate one more time at the reception on Sunday. Yes, the ceremony is the morning after the banger. Hydrate."
    },
    all: {
      title: "Hey {name}!",
      body: "You're basically family, so you get the whole thing: the rituals at home, the Sangeet banger, and the wedding. Wear something you don't mind getting a little turmeric on."
    },
    all_reception: {
      title: "Hey {name}!",
      body: "You're basically family, so you get the whole thing: the rituals at home, the Sangeet banger, the wedding, and the reception. Wear something you don't mind getting a little turmeric on."
    },
    allin: {
      title: "Hey {name}!",
      body: "You're all-in, which means everything: rituals at both our homes, the Sangeet banger, the baraat, the wedding and the reception. Three days, two families, one very tired dance floor. Pace yourself."
    },
    neel: {
      title: "Hey {name}!",
      body: "We're getting married, and you're coming along for all of it: the rituals at Neel's home, the Sangeet banger, the wedding day (Varghodo first, so warm up those legs for the baraat), and the reception."
    },
    family: {
      title: "Hey family!",
      body: "The whole thing, start to finish: rituals at home, the Sangeet, and the wedding."
    },
    custom: {
      title: "Hey {name}!",
      body: "We've saved you a spot at the events below. Can't wait to celebrate with you."
    },
    guest: {
      title: "Welcome!",
      body: "Our invite is personal, so it shows your events, timings and RSVP. Pop in the code from your link to open it up."
    }
  },

  /* Added to the greeting on shared links (askName: true). */
  SHARED_NOTE: "This is a shared link, so add your own name when you RSVP or leave a note.",

  /* ------------------------------------------------------------------
     Events. Times are 24h, Ahmedabad local time (IST).
     ------------------------------------------------------------------ */
  EVENTS: {
    home: {
      title: "Astha's Home Rituals",
      tagline: "Ganesh Sthapana · Pithi · Mameru",
      nav: "Astha's Home",
      date: "2027-01-15",
      start: "08:00",
      end: "16:30",
      venue: {
        name: "Astha's family home",
        address: "C-701 Vishwanath Sopan, Maher Homes, near Club 07, S.P. Ring Road, Shela, Ahmedabad"
      },
      mapUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("C-701 Vishwanath Sopan, Maher Homes, near Club 07, S.P. Ring Road, Shela, Ahmedabad"),
      schedule: [
        { time: "08:00", label: "Ganesh Sthapana", note: "Inviting Lord Ganesh to bless everything that follows" },
        { time: "09:00", label: "Mandap Muhurt", note: "The auspicious start of the mandap" },
        { time: "10:30", label: "Pithi", note: "Turmeric paste. It will get on you. That's the point." },
        { time: "12:00", label: "Graha Shanti", note: "Prayers for a peaceful start" },
        { time: "12:30", label: "Lunch" },
        { time: "15:00", label: "Rudu Mameru", note: "The bride's maternal uncle's family arrives with gifts" }
      ],
      dress: "Yellow or orange for Pithi (it's turmeric, so nothing precious).",
      colors: ["#F6C445", "#F28C28"]
    },
    groom_home: {
      title: "Neel's Home Rituals",
      tagline: "Ganesh Sthapana · Lagan · Haldi",
      nav: "Neel's Home",
      date: "2027-01-15",
      start: "08:15",
      end: "16:30",
      venue: {
        name: "Neel's family home",
        address: "G-105, Siddharth Icon, Godrej Garden City, Chandkheda, Ahmedabad 382470"
      },
      mapUrl: "https://share.google/l4ytpXaynVXJ8xmqU",
      schedule: [
        { time: "08:15", label: "Ganesh Sthapana", note: "Inviting Lord Ganesh to bless everything that follows" },
        { time: "09:30", label: "Graha Shanti", note: "Prayers for a peaceful start" },
        { time: "12:15", label: "Lagan Vadhavanu" },
        { time: "15:00", label: "Haldi", note: "Turmeric for the groom. Wear something you don't mind getting yellow." }
      ],
      dress: "Yellow for Haldi.",
      colors: ["#F6C445", "#FFE08A"]
    },
    sangeet: {
      title: "Sangeet Night",
      tagline: "The banger. DJ, Ras-Garba and zero chill.",
      nav: "Sangeet",
      date: "2027-01-15",
      start: "18:00",
      end: "23:59",
      venue: {
        name: "Bliss Dine Restaurant & Banquet",
        address: "42 Savitri Nagar, near Vishwakarma Temple, opp. Shreepati Apartments, Chandlodiya, Ahmedabad"
      },
      schedule: [
        { time: "18:00", label: "Dinner", note: "Eat well. You'll need it." },
        { time: "20:30", label: "Ras-Garba & Sangeet Sandhya", note: "Dandiya, performances, then the DJ takes over" }
      ],
      dress: "Aqua! The bride is in pink, so you bring the aqua.",
      colors: ["#7FFFD4", "#2EC4B6", "#00A6A6"]
    },
    wedding: {
      title: "The Wedding",
      tagline: "Jaan Aagman · Hastmelap",
      nav: "Wedding",
      date: "2027-01-16",
      start: "10:00",
      end: "15:00",
      venue: {
        name: "Bliss Dine Restaurant & Banquet",
        address: "42 Savitri Nagar, near Vishwakarma Temple, opp. Shreepati Apartments, Chandlodiya, Ahmedabad"
      },
      schedule: [
        { time: "10:00", label: "Jaan Aagman", note: "The groom's procession. Dance him in!" },
        { time: "12:30", label: "Hastmelap & Lunch", note: "The wedding ceremony, followed by lunch" }
      ],
      dress: "Light colours: pastels, ivory, blush, powder blue. The bride is in red.",
      colors: ["#FDF6E3", "#F8D7DA", "#D6EAF8", "#E3F4E1"]
    },
    groom_wedding: {
      title: "Wedding Day",
      tagline: "Varghodo · Hastmelap",
      nav: "Wedding Day",
      date: "2027-01-16",
      start: "07:30",
      end: "15:00",
      venues: [
        {
          label: "7:30 am · Varghodo",
          name: "Neel's family home",
          address: "G-105, Siddharth Icon, Godrej Garden City, Chandkheda, Ahmedabad 382470",
          mapUrl: "https://share.google/l4ytpXaynVXJ8xmqU"
        },
        {
          label: "12:30 pm · Wedding",
          name: "Bliss Dine Restaurant & Banquet",
          address: "42 Savitri Nagar, near Vishwakarma Temple, opp. Shreepati Apartments, Chandlodiya, Ahmedabad"
        }
      ],
      schedule: [
        { time: "07:30", label: "Varghodo (Jaan Prasthan)", note: "The baraat sets off from Neel's home. Bring your best dance moves to the road." },
        { time: "12:30", label: "Hastmelap & Lunch", note: "The wedding ceremony at Bliss Dine, followed by lunch" }
      ],
      dress: "Light colours: pastels, ivory, blush, powder blue. The bride is in red.",
      colors: ["#FDF6E3", "#F8D7DA", "#D6EAF8", "#E3F4E1"]
    },
    wedding_allin: {
      title: "Wedding Day",
      tagline: "Varghodo · Jaan Aagman · Hastmelap",
      nav: "Wedding Day",
      date: "2027-01-16",
      start: "07:30",
      end: "15:00",
      venues: [
        {
          label: "7:30 am · Varghodo",
          name: "Neel's family home",
          address: "G-105, Siddharth Icon, Godrej Garden City, Chandkheda, Ahmedabad 382470",
          mapUrl: "https://share.google/l4ytpXaynVXJ8xmqU"
        },
        {
          label: "10:00 am onwards · Jaan Aagman & Wedding",
          name: "Bliss Dine Restaurant & Banquet",
          address: "42 Savitri Nagar, near Vishwakarma Temple, opp. Shreepati Apartments, Chandlodiya, Ahmedabad"
        }
      ],
      schedule: [
        { time: "07:30", label: "Varghodo (Jaan Prasthan)", note: "The baraat sets off from Neel's home. Bring your best dance moves to the road." },
        { time: "10:00", label: "Jaan Aagman", note: "The baraat arrives at Bliss Dine. Dance him in!" },
        { time: "12:30", label: "Hastmelap & Lunch", note: "The wedding ceremony, followed by lunch" }
      ],
      dress: "Light colours: pastels, ivory, blush, powder blue. The bride is in red.",
      colors: ["#FDF6E3", "#F8D7DA", "#D6EAF8", "#E3F4E1"]
    },
    reception: {
      title: "Mameru & Reception",
      tagline: "One last celebration",
      nav: "Reception",
      date: "2027-01-17",
      start: "16:00",
      end: "22:30",
      venue: {
        name: "La Crest Restaurant & Banquet",
        address: ""
      },
      mapUrl: "https://maps.app.goo.gl/2pFfauZCNkKcQkwL7",
      schedule: [
        { time: "16:00", label: "Mameru", note: "The maternal uncle's family arrives with gifts" },
        { time: "18:30", label: "Reception", note: "Dinner, blessings and one more round on the dance floor" }
      ]
    }
  },

  /* ------------------------------------------------------------------
     Gallery. Two tabs: "us" and "gang" (friends' group photos).
     ------------------------------------------------------------------ */
  /* Always shown first on the wall (not stored in the Sheet). */
  WALL_PINNED: [
    { message: "Can't wait to celebrate with you all!", name: "Astha & Neel" }
  ],

  /* Shown under "The Gang" album. */
  GANG_NOTE: "These are just the few times someone remembered to hold the camera. Plenty of our favourite people aren't in these frames, and every one of them is part of this story. The group photo that really counts is the one we'll take together on the dance floor.",

  GALLERY: {
    us: [
      { src: "images/us-1.jpg" },
      { src: "images/us-2.jpg" },
      { src: "images/us-3.jpg" },
      { src: "images/us-4.jpg" }
    ],
    gang: [
      { src: "images/gang-1.jpg" },
      { src: "images/gang-2.jpg" },
      { src: "images/gang-3.jpg" },
      { src: "images/gang-4.jpg" },
      { src: "images/gang-5.jpg" }
    ]
  }
};
