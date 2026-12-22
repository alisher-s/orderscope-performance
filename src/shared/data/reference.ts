import type { Channel, OrderStatus, PaymentMethod, Region } from '../types';

export const REGIONS: Region[] = ['Europe', 'North America', 'Latin America', 'Asia', 'Middle East', 'Africa'];
export const STATUSES: OrderStatus[] = ['Delivered', 'Shipped', 'Processing', 'Cancelled', 'Returned'];
export const CHANNELS: Channel[] = ['Web', 'Mobile app', 'Marketplace'];
export const PAYMENTS: PaymentMethod[] = ['Card', 'PayPal', 'Bank transfer', 'Cash on delivery'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const COUNTRIES: { name: string; region: Region; weight: number }[] = [
  { name: 'Germany', region: 'Europe', weight: 9 },
  { name: 'France', region: 'Europe', weight: 7 },
  { name: 'Spain', region: 'Europe', weight: 5 },
  { name: 'Poland', region: 'Europe', weight: 4 },
  { name: 'United Kingdom', region: 'Europe', weight: 8 },
  { name: 'United States', region: 'North America', weight: 14 },
  { name: 'Canada', region: 'North America', weight: 5 },
  { name: 'Mexico', region: 'Latin America', weight: 4 },
  { name: 'Brazil', region: 'Latin America', weight: 5 },
  { name: 'Argentina', region: 'Latin America', weight: 2 },
  { name: 'Japan', region: 'Asia', weight: 6 },
  { name: 'South Korea', region: 'Asia', weight: 4 },
  { name: 'India', region: 'Asia', weight: 6 },
  { name: 'Kazakhstan', region: 'Asia', weight: 4 },
  { name: 'Singapore', region: 'Asia', weight: 2 },
  { name: 'United Arab Emirates', region: 'Middle East', weight: 3 },
  { name: 'Turkey', region: 'Middle East', weight: 3 },
  { name: 'Saudi Arabia', region: 'Middle East', weight: 2 },
  { name: 'Nigeria', region: 'Africa', weight: 2 },
  { name: 'South Africa', region: 'Africa', weight: 2 },
  { name: 'Egypt', region: 'Africa', weight: 2 },
];

/** Category -> products with a base unit price in USD. */
export const CATALOG: Record<string, [string, number][]> = {
  Electronics: [['Wireless earbuds', 89], ['4K monitor', 349], ['Mechanical keyboard', 129], ['USB-C hub', 49], ['Smartwatch', 249], ['Portable SSD 1 TB', 119]],
  'Home & Kitchen': [['Espresso machine', 399], ['Air fryer', 139], ['Chef knife set', 89], ['Robot vacuum', 299], ['Blender', 79]],
  Fashion: [['Leather jacket', 229], ['Running sneakers', 119], ['Wool scarf', 39], ['Denim jeans', 69], ['Backpack', 59]],
  Sports: [['Yoga mat', 35], ['Adjustable dumbbells', 189], ['Road bike helmet', 79], ['Tennis racket', 149], ['Camping tent', 219]],
  Beauty: [['Skincare set', 65], ['Hair dryer', 99], ['Perfume 50 ml', 85], ['Electric toothbrush', 59]],
  Books: [['Design patterns handbook', 45], ['Sci-fi box set', 59], ['Cookbook', 29], ['History atlas', 39]],
  Toys: [['Building blocks set', 79], ['RC car', 99], ['Board game', 39], ['Puzzle 1000 pcs', 25]],
  Grocery: [['Coffee beans 1 kg', 29], ['Green tea collection', 22], ['Olive oil 1 L', 18], ['Protein bars (24)', 36]],
};

export const FIRST_NAMES = ['Aigerim', 'Alex', 'Amir', 'Ana', 'Arman', 'Ben', 'Carla', 'Chen', 'Daniel', 'Dana', 'Elena', 'Emma', 'Farid', 'Grace', 'Hiro', 'Ines', 'Ivan', 'Jamal', 'Julia', 'Kai', 'Lena', 'Liam', 'Lucas', 'Maya', 'Mei', 'Nora', 'Omar', 'Priya', 'Rosa', 'Sam', 'Sara', 'Timur', 'Yuki', 'Zara'];
export const LAST_NAMES = ['Abenov', 'Becker', 'Costa', 'Dubois', 'Evans', 'Fischer', 'Garcia', 'Hassan', 'Ito', 'Jensen', 'Kim', 'Kowalski', 'Lopez', 'Martin', 'Nguyen', 'Okafor', 'Petrov', 'Rossi', 'Sato', 'Schmidt', 'Silva', 'Smith', 'Tanaka', 'Weber', 'Yilmaz', 'Zhang'];
