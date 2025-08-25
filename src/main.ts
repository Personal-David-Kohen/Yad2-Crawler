import {
  SORT_ORDERS,
  ENGINE_TYPES,
  GEARBOX_TYPES,
  MANUFACTURERS,
} from "@Constants/vehicle.constant";

import {
  compareObjectArrays,
  removeDuplicatesFromObjectArray,
} from "@Utilities/array.utility";

import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { schedule } from "node-cron";
import { chromium, Page } from "playwright";
import TelegramBot from "node-telegram-bot-api";
import { IBasicItem } from "@Interfaces/item.interface";
import { buildFilterQuery, IVehicleFilter } from "@Utilities/filter.utility";

const BASE_URL = "https://www.yad2.co.il/vehicles/cars";

const getItemLink = (item: IBasicItem) =>
  `https://www.yad2.co.il/vehicles/item/${item.token}`;

const TARGETS: IVehicleFilter[] = [
  {
    imgOnly: true,
    priceOnly: true,
    km: { min: -1, max: 190000 },
    price: { min: 10000, max: 65000 },
    engineType: [ENGINE_TYPES.PETROL],
    gearBox: [GEARBOX_TYPES.AUTOMATIC],
    engineval: { min: 1800, max: 5000 },
    Order: SORT_ORDERS.LOWEST_KILOMETRAGE,
    manufacturer: [
      MANUFACTURERS.AUDI,
      MANUFACTURERS.LEXUS,
      MANUFACTURERS.CADILLAC,
      MANUFACTURERS.MERCEDES,
    ],
  },
];

const getBatch = async (
  currentPage: number,
  browserPage: Page,
  filter: IVehicleFilter
): Promise<{ items: IBasicItem[]; hasMore: boolean }> => {
  if (browserPage.isClosed()) {
    return { items: [], hasMore: false };
  }

  try {
    const params = buildFilterQuery(filter);
    params.append("page", currentPage.toString());

    const url = new URL(BASE_URL);
    url.search = params.toString();

    browserPage.goto(url.toString());
    console.log(`Navigated to ${url.toString()}`);

    await browserPage.waitForLoadState("domcontentloaded");
    await browserPage.waitForTimeout(5000);

    const tag = await browserPage.evaluate(() => {
      return document.getElementById("__NEXT_DATA__")?.textContent || "";
    });

    if (!tag) {
      return { items: [], hasMore: false };
    }

    const data = JSON.parse(tag);

    const sections = data.props.pageProps.dehydratedState.queries;

    const cars: IBasicItem[] = sections
      .map((section) => [
        ...(section.state.data.private || []),
        ...(section.state.data.commercial || []),
      ])
      .flat();

    const isNextPageButtonDisabled = await browserPage.evaluate(() => {
      const [nextPageButton] = document.querySelectorAll(
        '[aria-label="עמוד הבא"]'
      );

      return nextPageButton?.ariaDisabled === "true";
    });

    const hasMore = !isNextPageButtonDisabled;

    if (!hasMore) {
      console.log("No more pages available.");
    }

    return { items: cars, hasMore };
  } catch (error) {
    console.error("Error fetching batch:", error);
    return { items: [], hasMore: false };
  }
};

const crawl = async (filter: IVehicleFilter) => {
  dotenv.config();

  const userDataDir = path.join(__dirname, "user-data");
  console.log(userDataDir);

  const browser = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
  });

  const page = await browser.newPage();

  let currentPage = 1;
  const cars: IBasicItem[] = [];

  while (true) {
    console.log(`Fetching page ${currentPage}`);
    const { items, hasMore } = await getBatch(currentPage, page, filter);

    currentPage++;
    cars.push(...items);

    if (!hasMore) {
      break;
    }

    await page.waitForTimeout(1000);
  }

  await page.close();
  await browser.close();

  console.log(`Fetched a total of ${cars.length} cars.`);

  if (!fs.existsSync("cars.json")) {
    fs.writeFileSync("cars.json", "[]");
  }

  const saved = JSON.parse(
    fs.readFileSync("cars.json", "utf-8")
  ) as IBasicItem[];

  const { added } = compareObjectArrays({
    compare: cars,
    original: saved,
    fields: ["token"],
  });

  console.log(`Found ${added.length} new cars.`);

  const deduped = removeDuplicatesFromObjectArray(
    [...saved, ...added],
    (item) => item.token
  );

  fs.writeFileSync("cars.json", JSON.stringify(deduped, null, 2));

  if (!added.length) {
    console.log("No new cars found, skipping notification.");
    return;
  }

  if (!saved.length) {
    console.log("No saved cars, skipping notification.");
    return;
  }

  const CHAT_ID = process.env.TELEGRAM_GROUP_ID;
  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

  if (!CHAT_ID || !BOT_TOKEN) {
    console.error("Telegram environment variables not set");
    return;
  }

  const bot = new TelegramBot(BOT_TOKEN, { polling: false });

  for (const car of added) {
    console.log("New car found:", getItemLink(car));

    const LINK = getItemLink(car);
    const PHOTO_URL = car.metaData.coverImage;

    await bot
      .sendPhoto(CHAT_ID, PHOTO_URL, { caption: `New car listed!\n${LINK}` })
      .then(() => console.log("Photo sent"))
      .catch(console.error);

    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
};

TARGETS.forEach((filter) => {
  crawl(filter).catch(console.error);
});

// every hour at minute 0
schedule("0 * * * *", () => {
  console.log("Running scheduled task:", new Date().toLocaleString());

  TARGETS.forEach((filter) => {
    crawl(filter).catch(console.error);
  });
});
