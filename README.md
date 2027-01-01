<p align="center">
  <img src="docs/readme/hero.jpg" alt="MILLIONmac: design your day, build your future. The Today, Nutrition and Gym screens on three phones." width="100%">
</p>

<h1 align="center">MILLIONmac ∞</h1>

<p align="center">
  <b>Design your day. Build your future.</b><br>
  One app for iPhone and Android that brings your habits, your food and your training together,<br>
  and shows you in one glance how today is going.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/iPhone-ready-b8f23c?style=for-the-badge&logo=apple&logoColor=0d1503" alt="iPhone">
  <img src="https://img.shields.io/badge/Android-ready-b8f23c?style=for-the-badge&logo=android&logoColor=0d1503" alt="Android">
  <img src="https://img.shields.io/badge/46-exercises-ff9a3d?style=for-the-badge" alt="46 exercises">
  <img src="https://img.shields.io/badge/92-foods-2ed3e6?style=for-the-badge" alt="92 foods">
  <img src="https://img.shields.io/badge/7-workouts-ff9a3d?style=for-the-badge" alt="7 ready-made workouts">
</p>

<p align="center">
  <a href="#-see-it-move">See it move</a> ·
  <a href="#-a-day-with-millionmac">A day with MILLIONmac</a> ·
  <a href="#-the-app-screen-by-screen">Screen by screen</a> ·
  <a href="#-how-every-number-is-worked-out">How the numbers work</a> ·
  <a href="#-under-the-hood">Under the hood</a> ·
  <a href="#-what-comes-next">What comes next</a>
</p>

---

## 🎬 See it move

<table>
  <tr>
    <td width="300" align="center">
      <img src="docs/readme/walkthrough.gif" alt="A recording of the app: ticking habits, adding a meal, logging water, browsing foods, opening a workout and logging three sets." width="270">
    </td>
    <td>
      <h3>One minute, the whole app</h3>
      <p>This is a real recording of MILLIONmac, not a mock-up. In it you see:</p>
      <ol>
        <li><b>Today</b>: three habits ticked, the rings fill up</li>
        <li><b>Meal plan</b>: breakfast added to the day in one tap</li>
        <li><b>Nutrition</b>: a litre of water logged in two taps</li>
        <li><b>Food library</b>: search "salmon", open its page</li>
        <li><b>Gym</b>: open Push day, read how to bench press</li>
        <li><b>Workout</b>: log three sets and finish</li>
      </ol>
      <p>▶️ <a href="docs/readme/millionmac-walkthrough.mp4"><b>Watch the full walkthrough with captions (MP4, 1 minute)</b></a></p>
    </td>
  </tr>
</table>

---

## ✨ Why people will love it

| | |
|---|---|
| 🎯 **One glance, whole day** | Three rings on the first screen: habits done, calories eaten, protein eaten. No digging through menus. |
| 🌙 **Built for real schedules** | Day worker, night shift or rotating shift, the meal plan moves with the hours you are actually awake. |
| 🥗 **Food figures you can trust** | Every one of the 92 foods carries values from USDA FoodData Central. Nothing is guessed. |
| 🏋️ **A coach in your pocket** | 46 exercises with the working muscles marked, written steps, coaching cues and common mistakes. |
| ↩️ **Never afraid to tap** | Every routine action happens at once and offers Undo. |
| 🔒 **Yours alone** | Every person sees only their own data, and can delete their whole account from inside the app. |

---

## 🗓 A day with MILLIONmac

```mermaid
flowchart LR
    A(["☀️ Wake up"]) --> B["Open <b>Today</b><br/>see rings and next meal"]
    B --> C["Tick habits<br/>as you go"]
    C --> D["Tap <b>Log</b><br/>on the next meal"]
    D --> E["Add water<br/>+250 / +500 ml"]
    E --> F["Open <b>Gym</b><br/>start a workout"]
    F --> G["Log sets,<br/>reps and kg"]
    G --> H(["🌙 Rings closed,<br/>streak grows"])

    style A fill:#b8f23c,color:#0d1503,stroke:#b8f23c
    style H fill:#b8f23c,color:#0d1503,stroke:#b8f23c
    style D fill:#12343a,color:#ffffff,stroke:#2ed3e6
    style E fill:#12343a,color:#ffffff,stroke:#2ed3e6
    style F fill:#3d2610,color:#ffffff,stroke:#ff9a3d
    style G fill:#3d2610,color:#ffffff,stroke:#ff9a3d
```

---

## 📱 The app, screen by screen

### 1 · Today

<img src="docs/readme/today.jpg" alt="Four phone screens: the Today screen with three rings, the habit list, the Habits tab and the profile." width="100%">

**How it works**

- **Three rings** show the share of today's habits done, calories eaten against the target, and protein eaten against the target.
- **Three tiles** underneath: current streak, calories left, protein left.
- **Next meal** shows the next meal in your plan with its photo, calories and protein. Tap **Log** to add it.
- **This week** shows seven capsules, one per day, filled to that day's habit score.
- **Habits** are grouped by morning, afternoon, evening and night. Tick a yes/no habit, or tap **+** on a counted habit (minutes, pages, glasses) until it reaches its goal. **Skip** takes a habit out of today without breaking the day.
- A habit can repeat every day, on weekdays, on weekends or on days you choose, and can be paused or archived without losing its history.

### 2 · Nutrition

<img src="docs/readme/nutrition.jpg" alt="Four phone screens: calories, macros and water; the meal plan; the food library; a food page for salmon." width="100%">

**How it works**

- **Your targets** (calories, protein, carbs, fat, fibre, water) are estimated from your age, height, weight, activity and goal. Tap *How it's worked out* to see every step.
- **What to eat and when** builds a meal plan around your wake-up and bedtime, and your shift. Each meal has a time, a calorie share and ready ideas made from foods in the library, with portions scaled to your target. One tap adds the whole meal; one tap undoes it.
- **Food library**: 92 foods, each with a photo, searchable, filtered by meal and by group, and respecting your diet (vegetarian, vegan, and so on).
- **Every food has its own page** with calories, protein, carbs, fat, fibre, sugars, saturated fat, sodium, vitamins and minerals for the serving you choose.
- **Water**: +250 ml or +500 ml, with Undo.
- **Last 7 days**: a calorie chart against your target.

### 3 · Gym

<img src="docs/readme/gym.jpg" alt="Four phone screens: the Gym tab with the week summary, the Push day workout, the barbell bench press page and a workout being logged." width="100%">

**How it works**

- **Your week** at the top: workouts, sets and kilograms moved from Monday to Sunday, with a dot for each training day.
- **7 ready-made workouts**: Full body starter, Home (no equipment), Push day, Pull day, Leg day, Core in 15 minutes and Conditioning circuit. Each lists its exercises with sets, reps and rest.
- **46 exercises**, searchable and filtered by body area and by muscle. Every exercise opens its own page: an illustration with the working muscles marked in violet, level, equipment, numbered steps, coaching cues, common mistakes, and an easier and a harder version.
- **Log a workout**: type reps and kilograms, tap **Add set**. Totals update as you go. Remove a set and Undo it. Add any exercise from the library mid-workout.
- **Your progress** on each exercise page: your best set and an estimated one-rep maximum.
- **History**: every finished workout, newest first.

### 4 · Getting started

<img src="docs/readme/start.jpg" alt="Four phone screens: sign in, profile choices, a sized meal plan, and exercise steps with coaching cues." width="100%">

**How it works**

1. **Create an account** with an email and password.
2. **Three short questions**: your name, when you wake and sleep, when you are at your best, and what you want more of. Every step can be skipped.
3. **A guided first habit** is suggested from your answers, so the Today screen is never empty.
4. **Add your body details** when you want nutrition targets. Until then the app says what is missing instead of inventing numbers.

#### 🔑 Try it with the demo account

Want to look around without creating an account? Sign in with the shared demo account, which already has habits, meals, water and a workout in it.

| | |
| --- | --- |
| **Email** | `demo.lifeos@example.com` |
| **Password** | `Lifeos-bArev64i` |

Everyone who reads this page shares this account, so its data can change at any time. Please don't store anything personal in it.

To use your own account instead, create one with a real email address and open the confirmation link sent to it before signing in. Made-up addresses are refused.

---

## 🧮 How every number is worked out

Nothing on screen is made up. Every figure is calculated on the server from what the person logged, by small, tested formulas.

<details open>
<summary><b>Habits and streaks</b></summary>

| Number | Rule |
|---|---|
| Day score | Habits completed ÷ habits scheduled that day. A skipped habit does not count as done. |
| Streak | Days in a row with every scheduled habit done. A day with nothing scheduled neither breaks nor extends it, and today does not break it until it is over. |
| "Today" | The date on the person's own phone, so the day follows their timezone. |

</details>

<details>
<summary><b>Nutrition targets</b></summary>

| Step | Rule |
|---|---|
| Resting energy | Mifflin-St Jeor: 10 × kg + 6.25 × cm − 5 × age, then +5 for men, −161 for women |
| Whole day | × activity factor: 1.2 sedentary · 1.375 light · 1.55 moderate · 1.725 active · 1.9 very active |
| Goal | Lose −15% (never more) · build muscle +10% · gain +15% |
| Protein | 1.2 to 1.8 g per kg of body weight, by goal |
| Fat | 25% of calories |
| Carbs | The calories that remain |
| Fibre | 14 g per 1,000 kcal |
| Water | 35 ml per kg of body weight |

Targets are shown only for adults (18 and over) and are labelled as estimates, not a medical prescription.

</details>

<details>
<summary><b>Food values and meal plan</b></summary>

| Number | Rule |
|---|---|
| What a serving gives | Value per 100 g (from USDA FoodData Central) × grams eaten ÷ 100 |
| Day shift, student, home | 4 meals: 25% · 30% · 15% · 30% of the day's calories |
| Night or rotating shift | 5 meals: 25% · 30% · 20% · 10% · 15% |
| Meal times | Spread between waking and sleeping, rounded to 15 minutes, and correct across midnight |
| Portions | Scaled to the meal's calorie share in half servings, between ½ and 2 |

</details>

<details>
<summary><b>Workouts</b></summary>

| Number | Rule |
|---|---|
| Kilograms moved | Reps × weight, added up over every weighted set |
| Best set | The heaviest weight; at the same weight, the most reps |
| Estimated one-rep maximum | Epley: weight × (1 + reps ÷ 30), only for sets of 1 to 10 reps |
| Week | Monday to Sunday, from logged workouts only. A skipped session is never counted. |

</details>

---

## 🛠 Under the hood

```mermaid
flowchart TB
    subgraph Phone["📱 MILLIONmac app · iPhone and Android"]
        UI["Screens<br/>Today · Habits · Nutrition · Gym · You"]
        ART["Pictures shipped inside the app<br/>46 exercise illustrations · 92 food photos"]
    end

    subgraph Server["☁️ Server"]
        API["Typed operations<br/>each one checks who is calling"]
        MATH["Formulas with tests<br/>habits · nutrition · meal plan · workouts"]
    end

    subgraph Data["🗄 Database"]
        MINE["Private to each person<br/>profile · habits · food · water · workouts"]
        SHARED["Shared reference<br/>foods · exercises · ready-made workouts"]
    end

    UI -- "signed-in requests" --> API
    API --> MATH
    API --> MINE
    API --> SHARED

    style Phone fill:#141916,color:#ffffff,stroke:#b8f23c
    style Server fill:#141916,color:#ffffff,stroke:#2ed3e6
    style Data fill:#141916,color:#ffffff,stroke:#ff9a3d
```

| Part | Built with |
|---|---|
| Phone app | Expo (React Native) with Expo Router and NativeWind, one codebase for iPhone and Android |
| Server | TanStack Start routes, validated with Zod, with a generated typed client for the phone |
| Data and sign-in | Lovable Cloud: database with row-level security, email sign-in |
| Tests | Vitest for every formula (`bun run test`) |

**Built to be trusted**

- **Private by design.** Database rules let a person read and write only their own rows, on every table.
- **No doubles on a bad connection.** Every record the phone creates carries its own id, so a retry after a lost answer never doubles a set, a meal or a glass of water.
- **Whole or nothing.** A meal is saved as one unit: either every food in it is logged, or none.
- **One source for every score.** The phone never does the sums; the server does, from stored logs.
- **Works in light and dark.**
- **Delete means delete.** Removing an account from the app removes its habits, food, water and workouts.

<details>
<summary><b>Where things live</b></summary>

```text
expo/                     the phone app
  app/                    screens (tabs, foods, exercises, routines, workouts, onboarding)
  components/             rings, habit rows, tab bar, shared pieces
  assets/                 app icon, exercise illustrations, food photos
  lib/                    theme, typed server client, helpers
src/
  routes/api/public/      the operations the phone calls
  lib/productivity.ts     habit scores and streaks
  lib/nutrition.ts        targets and food arithmetic
  lib/meal-plan.ts        meal times, shares and ideas
  lib/workout.ts          volume, best set, one-rep estimate
  test/                   tests for every formula
drizzle/migrations/       database tables and access rules
docs/readme/              the pictures and video on this page
```

</details>

---

## 🔎 Straight answers

| Question | Answer |
|---|---|
| Are the screenshots real? | Yes. Every screen on this page, and the recording, was captured from the running app with a demonstration account. |
| Where do the food values come from? | USDA FoodData Central (SR Legacy), stored per 100 g and scaled on the server. |
| Are the food photos and exercise pictures real photographs? | No. They are illustrations made for this app, in one consistent style. Exercise demonstrations are illustrations with written steps, not videos. |
| Is this medical advice? | No. Targets and the one-rep maximum are estimates and are labelled so in the app. |
| Is it in the App Store or Google Play? | Not yet. The app runs today in preview; store release is the next milestone. |

---

## 🚀 What comes next

- [x] Sign-in, onboarding and profile
- [x] Habits, daily tracking, streaks and the Today screen
- [x] Nutrition targets, 92 foods, shift-wise meal plan, water, 7-day chart
- [x] 46 exercises, 7 workouts, workout logging, history and personal records
- [ ] Weekly gym plan by day, rest timer, your own routines, progress charts
- [ ] More Indian foods, your own foods and custom meal times
- [ ] Rotating-shift calendar and a personal day boundary
- [ ] Body-weight tracking and private progress photos
- [ ] Focus timer, tasks, goals and journal
- [ ] Reminders, Google sign-in and store release

---

<p align="center">
  <img src="expo/assets/icon.png" alt="MILLIONmac infinity logo" width="72"><br>
  <b>MILLIONmac</b><br>
  <sub>Design your day. Build your future.</sub><br><br>
  <sub>Built with <a href="https://lovable.dev">Lovable</a></sub>
</p>
