// The Order Up! case: every word on its page. Portuguese is `ptOrderUpCopy`
// in pt.ts, typed by the same interface. The product behind the case is
// Bryan's own, in operation since 2025; Order Up!, Lou & Dot's and Paloma are
// fictional, and every price, order, guest and number in the demo is sample
// data. This file imports types only, so a plain Node test can load it.

import type { BoardCaseCopy, CaseDevice } from "./case.ts";

export type OrderUpDevice = CaseDevice;
export type OrderUpGroup =
  "website" | "access" | "restaurant" | "kitchen" | "guest";
export type OrderUpBoard = "mark" | "system" | "flow";

export type OrderUpCopy = BoardCaseCopy<OrderUpGroup, OrderUpBoard>;

export const orderUpCopy: OrderUpCopy = {
  kicker: "OWN PRODUCT · CASE 03",
  title: "Order Up!",
  intro:
    "Online ordering, a kitchen display and a storefront that carries the restaurant’s own name. It is a new identity and a redesign of a restaurant ordering product I designed and built, which is in operation today.",
  note: "Order Up!, Lou & Dot’s and Paloma are fictional. The interfaces are reinterpreted, not copied from the original. Prices, orders, guests and numbers are sample data, and this case does not claim that the original product does everything shown here.",
  demo: {
    open: "Open the demo",
    hint: "Opens over this page · about 20 screens · Esc to close",
    label: "Order Up! demo",
    newTab: "New tab",
    close: "Close the demo",
    loading: "Loading the demo…",
  },
  facts: [
    { term: "Since", value: "2025", wide: false },
    { term: "Status", value: "Original product in operation", wide: false },
    {
      term: "My role",
      value:
        "Branding, product concept, interface design, front end, back end and architecture decisions",
      wide: true,
    },
    {
      term: "Demo",
      value:
        "Website, help center, sign in and sign up, restaurant panel, kitchen display and guest ordering page, front end only. Nothing is saved, and every order is sample data.",
      wide: true,
    },
  ],
  tour: {
    heading: "The tour",
    device: "Screen size",
    steps: "Tour steps",
    desktop: "desktop",
    mobile: "mobile",
    previous: "Previous",
    next: "Next",
    shotAlt: "Order Up! · {title} · {device}",
    groups: {
      website: "Website",
      access: "Access",
      restaurant: "Restaurant",
      kitchen: "Kitchen",
      guest: "Guest",
    },
    captions: {
      desktop: {
        site: {
          title: "Marketing site",
          caption:
            "Built like the partner pages of iFood and 99Food: the promise in one line, three short guarantees and the sign-up form right in the first screen.",
        },
        benefits: {
          title: "What you get",
          caption:
            "Six benefits, each with one icon and one line. No stock photos, no filler.",
        },
        page: {
          title: "The restaurant’s own page",
          caption:
            "Two fictional restaurants on the same ordering page, each in its own warm color and lettering.",
        },
        kds: {
          title: "The kitchen on the site",
          caption:
            "The real kitchen display, shown at size, instead of a drawing of one.",
        },
        steps: {
          title: "Three steps",
          caption:
            "Sign up, add the menu, share the link. Each step shows the real thing: the form, the menu and a table QR card.",
        },
        plans: {
          title: "Plans",
          caption:
            "Three monthly plans with the popular one in brand red. The prices are fictional.",
        },
        faq: {
          title: "Questions owners ask",
          caption:
            "The doubts that stop a restaurant from signing up, answered in plain words.",
        },
        pricing: {
          title: "Pricing page",
          caption:
            "The same three plans on their own page, under a plain headline.",
        },
        compare: {
          title: "Compare plans",
          caption:
            "Every limit side by side, so nobody has to read the fine print.",
        },
        help: {
          title: "Help center",
          caption:
            "A search box first, six topics and the most read answers, with a way to reach a person.",
        },
        signup: {
          title: "Sign up",
          caption:
            "Four short steps. The first asks only what guests will see: name, address and how they get their food.",
        },
        golive: {
          title: "Ready to go live",
          caption:
            "The last step hands over the ordering link, the table QR codes and the restaurant panel.",
        },
        signin: {
          title: "Sign in",
          caption:
            "The brand red with the food tiles on one side, a plain form on the other. A text code works too.",
        },
        today: {
          title: "Today",
          caption:
            "What the owner checks during service: sales, ticket time, what is late, what is 86’d and every ticket on the line right now.",
        },
        orders: {
          title: "Orders",
          caption:
            "Storefront, QR and phone orders on one board, by stage. #0427 is ready and Dana has already been texted.",
        },
        new: {
          title: "A new order",
          caption:
            "A table order that just came in, waiting to be accepted, with its items and the changes in red.",
        },
        kitchen: {
          title: "Kitchen display",
          caption:
            "Tickets oldest first, yellow at nine minutes, red when late, and a big green Bump. Below, what is up at the pass and what comes next.",
        },
        bumped: {
          title: "After a bump",
          caption:
            "The late ticket is bumped, the shake on #0427 is crossed off, and the screen offers to recall the last ticket.",
        },
        menu: {
          title: "Menu",
          caption:
            "Items with their photos, prices and availability. Option groups have rules, and an option can be 86’d until a set time.",
        },
        storefront: {
          title: "Storefront settings",
          caption:
            "The restaurant picks its logo, color and headline font and sees its page change beside the form.",
        },
        customers: {
          title: "Customers",
          caption:
            "Every guest belongs to the restaurant: how often they order, what they usually get and a note for the kitchen.",
        },
        promos: {
          title: "Promotions",
          caption:
            "Deals guests see on the ordering page, each with how often it was used. The suggestion uses the restaurant’s own slow hours.",
        },
        reports: {
          title: "Reports",
          caption:
            "The week in four numbers, sales by day, best sellers and where orders came from.",
        },
        settings: {
          title: "Settings",
          caption:
            "Opening hours with special days, and a team where each role sees only what it needs.",
        },
      },
      mobile: {
        store: {
          title: "Lou & Dot’s ordering page",
          caption:
            "The restaurant’s page in its own mustard yellow, with the most ordered items up top.",
        },
        list: {
          title: "The menu",
          caption:
            "Every dish on a soft tile, with a plus button to add it. The bag stays at the bottom.",
        },
        item: {
          title: "Building the burger",
          caption:
            "A big picture of the dish, the price and the first option group.",
        },
        options: {
          title: "Options",
          caption:
            "A required group, extras up to four and one option that is out until 3 PM.",
        },
        bag: {
          title: "Your bag",
          caption:
            "The items with quantities you can change, and the pickup time.",
        },
        pay: {
          title: "Paying",
          caption:
            "Tip for the kitchen, a text when it’s ready, the total of $49.23 and Apple Pay.",
        },
        status: {
          title: "Your order is up",
          caption:
            "The words the cook calls at the pass, sent to Dana with the order number on the bag.",
        },
        site: {
          title: "Marketing site",
          caption:
            "On the phone, the promise and the three guarantees come first.",
        },
        form: {
          title: "Sign-up form",
          caption:
            "The form comes right after, in a white card on the brand red.",
        },
        benefits: {
          title: "What you get",
          caption: "The benefits stack, one icon and one line each.",
        },
        paloma: {
          title: "Same page, another restaurant",
          caption:
            "Paloma, a taqueria, on the same ordering page in its own pink and its own lettering.",
        },
        plans: {
          title: "The popular plan",
          caption: "The plan most kitchens pick, in brand red.",
        },
        orders: {
          title: "Orders on the phone",
          caption:
            "The restaurant panel works on a phone, with the menu as a row of icons at the top.",
        },
        kitchen: {
          title: "Kitchen on a small screen",
          caption:
            "Two columns of tickets, still with the time colors and a Bump on each.",
        },
        steps: {
          title: "First step",
          caption: "Sign up in about five minutes.",
        },
        faq: {
          title: "Questions",
          caption: "The answers open and close in place.",
        },
        signin: {
          title: "Sign in",
          caption: "The same form on a phone, with the food tiles left out.",
        },
        signup: {
          title: "Sign up on a phone",
          caption: "Each step fits one screen, with big options to tap.",
        },
        help: {
          title: "Help on a phone",
          caption: "The search comes first.",
        },
        customers: {
          title: "Customers on a phone",
          caption: "The guest list keeps name, orders and spend.",
        },
      },
    },
  },
  brief: {
    heading: "The challenge",
    lead: "Independent restaurants take orders from a website, a QR code at the table and the phone, and they want all of it under their own name. The kitchen needs those orders in one place, in the right order, and the guest wants to know when to come to the counter. The product had to:",
    items: [
      "put every order, from every channel, in one list the restaurant controls;",
      "get each order to the kitchen in sequence and show what is running late;",
      "let the guest order on a phone in a page that looks like the restaurant, not like us;",
      "tell the guest when the food is ready, without someone shouting names.",
    ],
    note: "The original product has its own name and its own market. For this case it got a fictional identity in English for the US, with prices in dollars.",
  },
  goals: {
    heading: "Design decisions",
    items: [
      "The order number is the thread. #0427 is the same on the board, the printed ticket, the kitchen display, the bag and the text message.",
      "In the kitchen, time decides the color. A ticket turns yellow at nine minutes and red when it is late. Nothing else on that screen is colored except modifiers.",
      "One color does the recognizing. Red-orange marks the brand and every main action; green appears only when food is ready, and red only when something is late.",
      "The restaurant’s brand leads on the storefront. Order Up! signs once, small and gray, at the bottom.",
      "An item is 86’d once and disappears from the storefront, the QR menu and the kitchen at the same time.",
    ],
  },
  done: {
    heading: "My role",
    lead: "It is my own product, and I worked on it from the name to the servers.",
    groups: [
      {
        title: "Me",
        items: [
          "Branding and the visual identity.",
          "Product concept and scope.",
          "Interface design for the website, the restaurant panel, the kitchen and the guest.",
          "Front-end development.",
          "Back-end development.",
          "Architecture decisions.",
        ],
      },
    ],
  },
  brand: {
    heading: "The identity",
    lead: "The reference is the big Brazilian delivery apps, iFood and 99Food: one loud color that does the recognizing, heavy lowercase type with soft ends, generous radii, food you want to tap, and partner pages that get straight to the sign-up. Order Up! takes that school for the restaurant’s side, without borrowing anyone’s marks.",
    cover:
      "Order red-orange #F5361B, ink, peach and light gray, Rubik in one family, and food as glossy 3D objects.",
    coverAlt:
      "Order Up! identity: the red-orange wordmark beside the Lou & Dot’s ordering page and the order-ready screen, with 3D fries and a drink",
    boards: {
      mark: {
        title: "Wordmark and icon",
        spec: "Lowercase Rubik ExtraBold; the icon keeps only “up!”",
      },
      system: {
        title: "Color, type and food tiles",
        spec: "One brand color, green only for ready, red only for late",
      },
      flow: {
        title: "One order, three screens",
        spec: "Dana’s phone, the kitchen display and the order-ready screen, all for #0427",
      },
    },
  },
  tech: {
    heading: "Engineering",
    lead: "The rows below are the product’s stack. The demo in this case is a separate front-end build made for the portfolio, with no server and no real accounts.",
    rows: [
      {
        term: "Front end",
        value:
          "Next.js, React, TypeScript, Tailwind CSS, Radix UI, TanStack Query, Zustand, React Hook Form, Zod, Recharts and Lucide",
      },
      {
        term: "Back end",
        value:
          "Java 21 and Spring Boot · modular monolith, multi-tenant · REST · JWT and role-based access · WebSocket for live orders · asynchronous events · features gated by plan",
      },
      {
        term: "Data",
        value: "PostgreSQL, Redis, RabbitMQ and Flyway",
      },
      {
        term: "Integrations",
        value:
          "Mercado Pago, PIX, WhatsApp Business API, Google Maps and Amazon S3",
      },
      {
        term: "Tests and quality",
        value:
          "JUnit, Mockito, Testcontainers, Vitest, React Testing Library, Playwright and SonarQube",
      },
      {
        term: "Deploy and monitoring",
        value:
          "Docker, Nginx, GitHub Actions, AWS EC2, RDS and S3, Cloudflare · Micrometer, Prometheus, Grafana and Sentry",
      },
      {
        term: "Demo",
        value:
          "HTML, CSS and JavaScript, no build step. Rubik, Shrikhand, Bagel Fat One, Alfa Slab One, Lucide icons and Microsoft Fluent Emoji (MIT) for the food",
      },
    ],
  },
  reimagined: {
    heading: "Reimagining",
    lead: "Order Up! starts from the original product and adds what a next version could look like. Here the two are kept apart:",
    original: {
      title: "From the original",
      items: [
        "restaurants taking orders under their own name;",
        "a panel where the restaurant receives orders and manages its menu;",
        "a page where guests order from their phone;",
        "a warm orange, pushed here into a red-orange.",
      ],
    },
    concepts: {
      title: "Concepts for this case",
      items: [
        "the Order Up! name, the wordmark and the delivery-app identity;",
        "the design of every screen in this case;",
        "the kitchen display with tickets colored by time;",
        "storefront settings with a live preview, and the order-ready text;",
        "the US market, English copy, dollar prices and the plans;",
        "Lou & Dot’s and Paloma, the fictional restaurants.",
      ],
    },
  },
  result: {
    heading: "What the demo shows",
    lead: "The demo follows one lunch rush from four sides: the website, the restaurant, the kitchen and the guest. In it you can:",
    items: [
      "open any order on the board and move it from new to ready to picked up;",
      "bump tickets on the kitchen display, mark items done and recall the last ticket;",
      "86 an item from the menu;",
      "order the Double Smash as Dana, from the menu to “your order is up”.",
    ],
  },
  cta: "Have a project like this? Write to",
  backAll: "Back to projects",
};
