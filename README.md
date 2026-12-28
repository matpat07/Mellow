# Mellow 🥣

> **Thick curd. Real fruit. 25g+ protein.**[cite: 2, 3]  
> A simple, mobile-friendly pre-order web app for **Mellow** — a college food startup serving fresh curd bowls and PB&J afternoon meal combos[cite: 1, 2, 3].

---

## 📖 What is Mellow?

**Mellow** is a campus food brand made for college students who want a filling, healthy, high-protein meal during their afternoon break[cite: 2, 3]. 

Instead of making extra food and wasting it, Mellow works on a **pre-order model**:
1. Students open a link from Instagram or WhatsApp (no app store download needed)[cite: 1].
2. They pick their bowl or combo and pay online **before 10:00 PM** the night before[cite: 1, 2].
3. The next morning, we know the **exact** number of bowls and sandwiches to prepare[cite: 1].
4. Everything is delivered fresh at once during the **afternoon break** at one campus pickup spot[cite: 1, 2, 4].

---

## 🥣 What We Sell (Menu)

| Item | What's Inside | Price |
| :--- | :--- | :--- |
| **Chocolate Curd Bowl (200g)** | Thick curd, banana, apple, cocoa, choco chips, cinnamon, muesli, roasted seed mix, honey | **₹150** |
| **Normal / Exotic Curd Bowl (200g)** | Thick curd, dragon fruit / pomegranate / seasonal fruits, muesli, roasted seed mix, honey | **₹150** |
| **PB&J Sandwich** | Whole wheat bread, peanut butter, fruit jam (packed so it never gets soggy) | **₹45** |
| **Complete Meal Combo** | Any 200g Curd Bowl + 1 PB&J Sandwich (**25g+ protein**, saves ₹15) | **₹180**[cite: 1, 2] |

*(We also keep Fruit Salad Cups at ₹60 on the side when needed.)*[cite: 2]

---

## 📱 Complete App Layout

Since most students will open Mellow on their phone, the app is designed **mobile-first** with just 4 simple customer screens and 1 private admin page[cite: 1].

### 1. Home & Menu Page (`/`)
+------------------------------------------+
|  [Mellow Logo]                           |
|  "Orders for tomorrow close in 03h 14m"  |  <-- Live countdown banner
+------------------------------------------+
|                                          |
|  [ Meal Combo — BEST VALUE ]             |
|  Curd Bowl + PB&J (25g+ Protein)         |
|  ₹180                        [ -  1  + ] |
|                                          |
|  [ Chocolate Curd Bowl ]                 |
|  200g thick curd, banana, apple, cocoa   |
|  ₹150                        [  + Add  ] |
|                                          |
|  [ Normal / Exotic Curd Bowl ]           |
|  200g thick curd, fresh seasonal fruits  |
|  ₹150                        [  + Add  ] |
|                                          |
|  [ PB&J Sandwich ]                       |
|  Whole wheat, peanut butter & jam        |
|  ₹45                         [  + Add  ] |
|                                          |
+------------------------------------------+
|  1 item  |  ₹180          [ Checkout → ] |  <-- Sticky bottom bar
+------------------------------------------+

* **If it is past 10:00 PM** (or the daily limit is full), the banner turns red/muted and says *"Closed for tomorrow — orders reopen for the next batch"*[cite: 1].

### 2. Checkout Page (`/checkout`)
* **No account or password needed**[cite: 1]. Students just fill in:
  * **Name**
  * **10-digit WhatsApp Number** (for pickup updates)[cite: 1]
  * **Department / Year** (optional, helps at pickup)[cite: 1]
  * **Notes / Allergies** (e.g., *"no banana"*, *"no peanuts"*)[cite: 1]
* **Order Summary:** Shows items and final amount.
* **Pay Button:** Opens UPI (GPay, PhonePe, Paytm) via Razorpay[cite: 1].

### 3. Order Confirmation Page (`/order/[id]`)
* Displays a digital **Meal Token** (for example: `#CB-104`)[cite: 1].
* Reminds the student of the **pickup spot and afternoon break time**[cite: 1, 2].
* Includes a button to **join the WhatsApp update group**[cite: 1].

### 4. Private Admin Dashboard (`/admin` — For You & Your Mom)
Protected by a simple email + password login[cite: 1]. Has **3 easy tabs**:
1. **Morning Prep Summary:** Shows big, clear numbers for tomorrow's batch (e.g., *"Total Combos: 12 | Choco Bowls: 3 | Exotic Bowls: 1 | Total Curd Needed: 3.2 kg | Bread Slices: 28"*)[cite: 1].
2. **Pickup Checklist:** A table with `Token # | Name | Phone | Items | Notes | [Done]` so handing out bowls at college takes 10 minutes[cite: 1].
3. **Quick Controls:** Switch any item to **"Sold Out"**, pause orders manually, or change the daily bowl limit[cite: 1].

---

## 🛠️ Tools We Use (Free Tier Friendly)

| Part | Tool | What it does |
| :--- | :--- | :--- |
| **Website / UI** | **Next.js + Tailwind CSS** | Builds the mobile-friendly screens and makes it installable like an app |
| **Database & Login** | **Supabase** | Stores the menu, orders, settings, and protects the `/admin` page |
| **Payments** | **Razorpay** | Handles UPI payments (GPay, PhonePe, Paytm) securely |
| **Hosting** | **Vercel** | Puts the website live on the internet for free[cite: 1] |

---

## 🎨 Brand Colors

* **Warm Cream:** `#FAF6F0` (soft background)
* **Berry Magenta:** `#953A90` (brand accent)
* **Deep Plum:** `#4E2780` (brand accent)
* **Espresso Cocoa:** `#3B261D` (main text & logo)
* **Soft Blush:** `#FFF4FB` (light text on dark theme)[cite: 3]

---

## 🗺️ Build Plan

- [ ] **Step 1:** Set up database tables in Supabase (`menu_items`, `orders`, `order_items`, `app_settings`)
- [ ] **Step 2:** Add admin login so only we can open `/admin`
- [ ] **Step 3:** Build the mobile menu, cart bar, and 10 PM countdown timer
- [ ] **Step 4:** Connect the backend to save orders and calculate real prices safely
- [ ] **Step 5:** Add Razorpay UPI payments (test mode first, then live)
- [ ] **Step 6:** Build the `/admin` prep summary and pickup checklist
- [ ] **Step 7:** Deploy on Vercel and add the "Add to Home Screen" app setup[cite: 1]

---

## ⚙️ How to Run Locally

```bash
# 1. Download the project
git clone [https://github.com/](https://github.com/)<your-username>/mellow-web.git
cd mellow-web

# 2. Install packages
npm install

# 3. Copy the environment file and fill in your keys
cp .env.example .env.local

# 4. Start the app
npm run dev
