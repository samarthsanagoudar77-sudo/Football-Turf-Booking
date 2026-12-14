const assert = require("assert");
const crypto = require("crypto");
const path = require("path");
const mysql = require("mysql2/promise");
const { Builder, By, until } = require("selenium-webdriver");
const edge = require("selenium-webdriver/edge");

require("dotenv").config({
  path: path.resolve(__dirname, "../backend/.env")
});

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";
const IS_HEADLESS = process.argv.includes("--headless");

const TEST_NAME = "Selenium Test Player";
const TEST_PHONE_10 = "9999999999";
const TEST_PHONE_FULL = `+91${TEST_PHONE_10}`;
const TEST_OTP = "123456";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stepPause = (ms = 2000) => sleep(IS_HEADLESS ? 100 : ms);

async function slowType(element, text) {
  if (IS_HEADLESS) {
    await element.sendKeys(text);
    return;
  }
  for (const ch of text) {
    await element.sendKeys(ch);
    await sleep(90);
  }
}

async function clickElement(driver, element) {
  await driver.executeScript(
    "arguments[0].scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });",
    element
  );
  await sleep(IS_HEADLESS ? 150 : 500);
  await element.click();
}

function getTomorrowDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
}

async function checkServersUp() {
  for (const [label, url] of [
    ["Backend", `${BACKEND_URL}/`],
    ["Frontend", `${FRONTEND_URL}/home.html`]
  ]) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      throw new Error(
        `${label} is not reachable at ${url}. Start WampServer, backend, and frontend first. (${err.message})`
      );
    }
  }
}

async function getDbConnection() {
  return mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "turf_booking"
  });
}

async function cleanupTestData(db) {
  await db.execute("DELETE FROM otps WHERE phone = ?", [TEST_PHONE_FULL]);
  await db.execute("DELETE FROM users WHERE phone = ?", [TEST_PHONE_FULL]);
}

async function setKnownTestOtp(db, phone, otp) {
  const otpHash = crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(phone + otp)
    .digest("hex");

  await db.execute("UPDATE otps SET otp_hash = ? WHERE phone = ?", [
    otpHash,
    phone
  ]);
}

async function runTests() {
  console.log("=== TurfTime Selenium WebDriver Test Suite ===\n");

  await checkServersUp();
  const db = await getDbConnection();
  await cleanupTestData(db);

  const options = new edge.Options();
  if (IS_HEADLESS) {
    options.addArguments("--headless=new", "--disable-gpu", "--window-size=1440,900");
  } else {
    options.addArguments("--start-maximized");
  }

  const driver = await new Builder()
    .forBrowser("MicrosoftEdge")
    .setEdgeOptions(options)
    .build();

  const results = [];
  const record = (name, passed, detail = "") => {
    results.push({ name, passed, detail });
    console.log(`${passed ? "[PASS]" : "[FAIL]"} ${name}${detail ? " - " + detail : ""}`);
  };

  try {
    // ------------------------------------------------------------------
    // TEST 1: Home Page Load & Navigation to Login Page
    // ------------------------------------------------------------------
    console.log("-> Running Test 1: Opening Home page...");
    await driver.get(`${FRONTEND_URL}/home.html`);
    await driver.wait(until.titleContains("TurfTime - Home"), 8000);
    const heroHeading = await driver.findElement(By.css(".hero h1")).getText();
    assert(heroHeading.includes("PLAY MORE"), "Hero heading mismatch");

    const facilityCards = await driver.findElements(By.css(".facility-card"));
    assert.strictEqual(facilityCards.length, 3, "Expected 3 facility cards");
    await stepPause(2200);

    const loginBtn = await driver.findElement(By.css("nav .login-button"));
    await driver.executeScript("window.scrollTo({ top: 0, behavior: 'instant' });");
    await sleep(IS_HEADLESS ? 150 : 500);
    await loginBtn.click();
    await driver.wait(until.urlContains("/login.html"), 8000);
    await stepPause(1800);
    record("Test 1: Home page load & navigation to /login.html", true);

    // ------------------------------------------------------------------
    // TEST 2: Auth Guard Redirect on /booking.html when Logged Out
    // ------------------------------------------------------------------
    console.log("-> Running Test 2: Testing Auth Guard on /booking.html...");
    await driver.get(`${FRONTEND_URL}/booking.html`);
    await driver.wait(until.urlContains("/login.html"), 8000);
    await stepPause(2000);
    record("Test 2: Protected /booking.html redirects unauthenticated user to /login.html", true);

    // ------------------------------------------------------------------
    // TEST 3: Sign Up Tab + Wrong OTP Exception Check
    // ------------------------------------------------------------------
    console.log("-> Running Test 3: Testing Sign Up & Invalid OTP check...");
    const signUpTab = await driver.findElement(
      By.xpath("//div[contains(@class,'auth-tabs')]//button[contains(text(),'Sign Up')]")
    );
    await clickElement(driver, signUpTab);
    await stepPause(1500);

    await slowType(await driver.findElement(By.id("authName")), TEST_NAME);
    await stepPause(800);
    await slowType(await driver.findElement(By.id("authPhone")), TEST_PHONE_10);
    await stepPause(1200);
    await clickElement(driver, await driver.findElement(By.css(".auth-form button[type='submit']")));

    await driver.wait(until.elementLocated(By.id("authOtp")), 8000);
    await stepPause(1800);

    // Try wrong OTP first to verify error feedback
    await slowType(await driver.findElement(By.id("authOtp")), "000000");
    await stepPause(1000);
    await clickElement(driver, await driver.findElement(By.css(".auth-form button[type='submit']")));
    const errMsgEl = await driver.wait(
      until.elementLocated(By.css(".auth-form .status-message")),
      8000
    );
    await driver.wait(async () => {
      const txt = await errMsgEl.getText();
      return txt.includes("Incorrect OTP");
    }, 8000);
    await stepPause(2000);
    record("Test 3: Invalid OTP shows 'Incorrect OTP' validation message", true);

    // ------------------------------------------------------------------
    // TEST 4: Valid OTP Verification & Redirect to /booking.html
    // ------------------------------------------------------------------
    console.log("-> Running Test 4: Verifying valid OTP & logging in...");
    await setKnownTestOtp(db, TEST_PHONE_FULL, TEST_OTP);

    const otpInput = await driver.findElement(By.id("authOtp"));
    await otpInput.clear();
    await slowType(otpInput, TEST_OTP);
    await stepPause(1500);

    await clickElement(driver, await driver.findElement(By.css(".auth-form button[type='submit']")));
    await driver.wait(until.urlContains("/booking.html"), 10000);

    const navUser = await driver.wait(
      until.elementLocated(By.css(".nav-user span")),
      8000
    );
    const greeting = await navUser.getText();
    assert(greeting.includes(TEST_NAME), `Expected greeting with ${TEST_NAME}, got ${greeting}`);
    await stepPause(2200);
    record("Test 4: OTP verification & redirect to /booking.html", true);

    // ------------------------------------------------------------------
    // TEST 5: Live Slot Availability Check & Confirm Booking
    // ------------------------------------------------------------------
    console.log("-> Running Test 5: Selecting date, duration & booking turf slot...");
    const tomorrow = getTomorrowDateString();
    const dateInput = await driver.findElement(By.id("date"));
    // Set date reliably on <input type="date"> in Chromium/Edge
    await driver.executeScript(
      `const el = arguments[0];
       const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
       nativeSetter.call(el, arguments[1]);
       el.dispatchEvent(new Event('input', { bubbles: true }));
       el.dispatchEvent(new Event('change', { bubbles: true }));`,
      dateInput,
      tomorrow
    );
    await stepPause(1200);

    const durationSelect = await driver.findElement(By.id("duration"));
    await durationSelect.sendKeys("2 Hours");
    await stepPause(1800);

    await driver.wait(until.elementLocated(By.css(".slot-grid .slot-button")), 8000);
    const availableSlots = await driver.findElements(
      By.css(".slot-grid .slot-button:not([disabled])")
    );
    assert(availableSlots.length > 0, "Expected at least one available slot");
    const chosenSlot = availableSlots[0];
    const chosenLabel = await chosenSlot.findElement(By.css("strong")).getText();

    await clickElement(driver, chosenSlot);
    await stepPause(2000);

    const summary = await driver.findElement(By.css(".booking-summary")).getText();
    assert(summary.includes("₹1000"), "Expected summary amount ₹1000 for 2 hours");

    await clickElement(driver, await driver.findElement(By.css(".booking-form button[type='submit']")));
    const confirmationEl = await driver.wait(
      until.elementLocated(By.css(".confirmation")),
      8000
    );
    const confirmationText = await confirmationEl.getText();
    assert(confirmationText.includes("Booking Confirmed!"), "Confirmation card missing");
    await stepPause(2800);
    record(`Test 5: Slot (${chosenLabel}) selected & booking saved to MySQL`, true);

    // ------------------------------------------------------------------
    // TEST 6: Double-Booking Prevention & Logout Flow
    // ------------------------------------------------------------------
    console.log("-> Running Test 6: Verifying double-booking block & Logout...");
    const dateInput2 = await driver.findElement(By.id("date"));
    await driver.executeScript(
      `const el = arguments[0];
       const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
       nativeSetter.call(el, arguments[1]);
       el.dispatchEvent(new Event('input', { bubbles: true }));
       el.dispatchEvent(new Event('change', { bubbles: true }));`,
      dateInput2,
      tomorrow
    );

    await driver.wait(until.elementLocated(By.css(".slot-grid .slot-button")), 8000);
    const bookedSlotAfter = await driver.findElement(
      By.xpath(`//div[contains(@class,'slot-grid')]//button[.//strong[text()='${chosenLabel}']]`)
    );
    const disabledAttr = await bookedSlotAfter.getAttribute("disabled");
    const slotLabel = await bookedSlotAfter.findElement(By.css("small")).getText();
    assert(
      disabledAttr !== null && slotLabel === "Booked",
      `${chosenLabel} slot should now show Booked and be disabled`
    );
    await stepPause(2200);

    await driver.executeScript("window.scrollTo({ top: 0, behavior: 'instant' });");
    await sleep(IS_HEADLESS ? 150 : 600);
    await (await driver.findElement(By.css(".nav-user .login-button"))).click();
    await driver.wait(until.urlContains("/home.html"), 8000);
    await stepPause(2000);
    record(`Test 6: Overlapping slot (${chosenLabel}) prevented ('Booked') & Logout works`, true);
  } catch (err) {
    record("Selenium E2E Execution", false, err.message);
    process.exitCode = 1;
  } finally {
    await cleanupTestData(db);
    await db.end();
    await driver.quit();
  }

  console.log("\n=== Test Summary ===");
  const passedCount = results.filter((r) => r.passed).length;
  console.log(`${passedCount} / ${results.length} tests passed.`);
}

runTests().catch((err) => {
  console.error("[ERROR]", err.message);
  process.exit(1);
});
