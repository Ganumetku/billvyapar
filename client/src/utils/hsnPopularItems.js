/**
 * Curated popular retail & trade HSN mappings (English + Hindi/Hinglish keywords).
 * Every HSN code listed here MUST exist in public/data/hsn/index-light.json
 * (verified by hsnFinder.test.js).
 */
export const HSN_POPULAR_ITEMS = [
  {
    id: 'mobile-phone',
    label: 'Mobile / Smartphone / Keypad Phone',
    keywords: [
      'mobile',
      'mobile phone',
      'smartphone',
      'smartphones',
      'phone',
      'keypad phone',
      'feature phone',
      'cellphone',
      'cell phone',
      'android',
      'iphone'
    ],
    codes: ['85171300', '85171400']
  },
  {
    id: 'laptop-computer',
    label: 'Laptop / Computer',
    keywords: ['laptop', 'computer', 'notebook', 'desktop', 'pc'],
    codes: ['847130', '8471']
  },
  {
    id: 'rice-chawal',
    label: 'Chawal (Rice)',
    keywords: ['chawal', 'rice', 'basmati', 'paddy', 'dhan'],
    codes: ['1006']
  },
  {
    id: 'atta-wheat-flour',
    label: 'Atta / Wheat Flour / Maida',
    keywords: ['atta', 'aata', 'wheat flour', 'flour', 'maida', 'gehu', 'besan'],
    codes: ['1101']
  },
  {
    id: 'dal-pulses',
    label: 'Dal / Pulses',
    keywords: ['dal', 'daal', 'pulses', 'chana', 'moong', 'toor', 'arhar', 'masoor', 'urad', 'rajma'],
    codes: ['0713']
  },
  {
    id: 'cheeni-sugar',
    label: 'Cheeni (Sugar)',
    keywords: ['cheeni', 'chini', 'sugar', 'shakkar'],
    codes: ['1701']
  },
  {
    id: 'chai-tea',
    label: 'Chai (Tea)',
    keywords: ['chai', 'tea', 'chaipatti', 'chai patti', 'green tea'],
    codes: ['0902']
  },
  {
    id: 'coffee',
    label: 'Coffee',
    keywords: ['coffee', 'koffee'],
    codes: ['0901']
  },
  {
    id: 'doodh-milk',
    label: 'Doodh (Milk)',
    keywords: ['doodh', 'dudh', 'milk', 'cream'],
    codes: ['0401']
  },
  {
    id: 'paneer-cheese',
    label: 'Paneer / Cheese',
    keywords: ['paneer', 'cheese', 'curd'],
    codes: ['0406']
  },
  {
    id: 'ghee-butter',
    label: 'Ghee / Butter',
    keywords: ['ghee', 'desi ghee', 'butter', 'makhan'],
    codes: ['0405']
  },
  {
    id: 'soybean-oil',
    label: 'Soybean Oil',
    keywords: ['soybean', 'soybean oil', 'soya oil'],
    codes: ['1507']
  },
  {
    id: 'groundnut-oil',
    label: 'Groundnut Oil',
    keywords: ['groundnut', 'groundnut oil', 'peanut oil', 'moongfali tel'],
    codes: ['1508']
  },
  {
    id: 'palm-oil',
    label: 'Palm Oil',
    keywords: ['palm oil', 'palmolein'],
    codes: ['1511']
  },
  {
    id: 'sunflower-oil',
    label: 'Sunflower Oil',
    keywords: ['sunflower', 'sunflower oil'],
    codes: ['1512']
  },
  {
    id: 'mustard-oil',
    label: 'Mustard Oil (Sarson Tel)',
    keywords: ['mustard', 'mustard oil', 'sarson', 'sarson tel', 'sarso'],
    codes: ['1514']
  },
  {
    id: 'edible-oil-general',
    label: 'Tel / Edible Oil',
    keywords: ['tel', 'edible oil', 'cooking oil', 'khane ka tel', 'oil'],
    codes: ['1514', '1507', '1512', '1511', '1508']
  },
  {
    id: 'biscuit',
    label: 'Biscuit / Bakery',
    keywords: ['biscuit', 'biscuits', 'biskut', 'cookies', 'bread', 'cake', 'rusk'],
    codes: ['1905']
  },
  {
    id: 'sabun-soap',
    label: 'Sabun (Soap)',
    keywords: ['sabun', 'soap', 'bath soap', 'handwash', 'nahane ka sabun'],
    codes: ['3401']
  },
  {
    id: 'shampoo',
    label: 'Shampoo / Hair Oil',
    keywords: ['shampoo', 'hair oil', 'conditioner'],
    codes: ['3305']
  },
  {
    id: 'toothpaste-manjan',
    label: 'Toothpaste / Manjan',
    keywords: ['toothpaste', 'manjan', 'dant manjan', 'tooth powder'],
    codes: ['3306']
  },
  {
    id: 'detergent-washing-powder',
    label: 'Detergent / Washing Powder',
    keywords: ['detergent', 'washing powder', 'surf', 'laundry soap', 'kapde dhone ka powder'],
    codes: ['3402']
  },
  {
    id: 'dawai-medicine',
    label: 'Dawai / Medicine',
    keywords: ['dawai', 'dawa', 'davai', 'medicine', 'medicines', 'tablet', 'syrup', 'pharma'],
    codes: ['3004']
  },
  {
    id: 'cement',
    label: 'Cement',
    keywords: ['cement', 'siment'],
    codes: ['2523']
  },
  {
    id: 'sariya-tmt-steel',
    label: 'Sariya / TMT Steel Bar',
    keywords: ['sariya', 'saria', 'steel bar', 'tmt', 'tmt bar', 'iron rod'],
    codes: ['7214']
  },
  {
    id: 'paint',
    label: 'Paint / Varnish',
    keywords: ['paint', 'paints', 'wall paint', 'varnish', 'enamel', 'primer'],
    codes: ['3208', '3209']
  },
  {
    id: 'tyre',
    label: 'Tyre',
    keywords: ['tyre', 'tyres', 'tire', 'tires'],
    codes: ['4011']
  },
  {
    id: 'footwear-joota-chappal',
    label: 'Joota / Chappal / Footwear',
    keywords: ['joota', 'juta', 'chappal', 'footwear', 'shoes', 'shoe', 'sandal', 'slipper', 'slippers'],
    codes: ['6402', '6403', '6404', '6401', '6405']
  },
  {
    id: 'shirt',
    label: 'Shirt',
    keywords: ['shirt', 'shirts', 'kameez', 'formal shirt'],
    codes: ['6205', '6105']
  },
  {
    id: 't-shirt',
    label: 'T-Shirt',
    keywords: ['t-shirt', 'tshirt', 't shirt', 'tee', 'vest', 'baniyan'],
    codes: ['6109']
  },
  {
    id: 'pankha-fan',
    label: 'Pankha (Ceiling / Table Fan)',
    keywords: ['pankha', 'fan', 'fans', 'ceiling fan', 'table fan', 'exhaust fan'],
    codes: ['841451']
  },
  {
    id: 'charger',
    label: 'Mobile Charger / Adapter',
    keywords: ['charger', 'mobile charger', 'adapter', 'power adapter'],
    codes: ['850440']
  },
  {
    id: 'earphone-headphone',
    label: 'Earphone / Headphone',
    keywords: ['earphone', 'earphones', 'headphone', 'headphones', 'earbuds', 'neckband'],
    codes: ['851830']
  },
  {
    id: 'tv-television',
    label: 'TV / Television',
    keywords: ['tv', 'television', 'led tv', 'smart tv', 'monitor'],
    codes: ['8528']
  },
  {
    id: 'fridge-refrigerator',
    label: 'Fridge / Refrigerator',
    keywords: ['fridge', 'refrigerator', 'freezer', 'deep freezer'],
    codes: ['8418']
  },
  {
    id: 'ac-air-conditioner',
    label: 'AC / Air Conditioner',
    keywords: ['ac', 'air conditioner', 'air conditioning', 'split ac', 'window ac'],
    codes: ['8415']
  },
  {
    id: 'wire-cable',
    label: 'Wire / Cable',
    keywords: ['wire', 'cable', 'electric wire', 'taar', 'tar', 'data cable', 'optical fibre'],
    codes: ['8544']
  },
  {
    id: 'led-bulb',
    label: 'LED Bulb / Lamp',
    keywords: ['led bulb', 'bulb', 'led lamp', 'led light', 'tube light'],
    codes: ['853952', '8539']
  },
  {
    id: 'furniture',
    label: 'Furniture',
    keywords: ['furniture', 'chair', 'table', 'sofa', 'bed', 'almirah', 'cupboard'],
    codes: ['9403']
  },
  {
    id: 'household-plastic',
    label: 'Plastic Items / Household Plastic',
    keywords: ['plastic items', 'household plastic', 'plastic', 'bucket', 'mug', 'lunch box'],
    codes: ['3924']
  },
  {
    id: 'gold-jewellery',
    label: 'Sone Ke Gehne / Gold Jewellery',
    keywords: ['sone ke gehne', 'gold jewellery', 'jewellery', 'jewelry', 'gold', 'sona', 'chandi', 'silver'],
    codes: ['7113']
  },
  {
    id: 'cycle',
    label: 'Cycle / Bicycle',
    keywords: ['cycle', 'bicycle', 'saikal'],
    codes: ['8712']
  },
  {
    id: 'scooter-bike',
    label: 'Scooter / Bike / Motorcycle',
    keywords: ['scooter', 'bike', 'motorcycle', 'scooty', 'two wheeler'],
    codes: ['8711']
  }
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches a text query against curated shopkeeper popular HSN keywords using
 * whole-word / phrase boundaries (prevents false partial matches like "ac" in "machine").
 *
 * @param {string} query
 * @returns {Array<{ code: string, label: string, matchedKeyword: string, score: number }>}
 */
export function matchPopularHsnItems(query) {
  const clean = String(query ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean || /^\d+$/.test(clean.replace(/\s+/g, ''))) {
    return [];
  }

  const queryTokens = clean.split(/[\s,;/()]+/).filter(Boolean);
  const candidates = [];

  for (const group of HSN_POPULAR_ITEMS) {
    let bestScore = -1;
    let bestKeyword = '';

    for (const kw of group.keywords) {
      let score = -1;
      if (clean === kw) {
        score = 1000;
      } else if (new RegExp(`(?:^|[\\s,;/()])${escapeRegExp(kw)}(?:$|[\\s,;/()])`, 'i').test(clean)) {
        score = kw.includes(' ') ? 900 : 750;
      } else if (
        queryTokens.length === 1 &&
        queryTokens[0].length >= 3 &&
        !kw.includes(' ') &&
        kw.startsWith(queryTokens[0])
      ) {
        // Safe prefix boost for single-word partial typing (e.g. "chaw" -> "chawal"),
        // without matching multi-word phrases like "mobile charger" for "mobile".
        score = 520;
      } else if (queryTokens.length > 1 && kw.split(/\s+/).every((kTok) => queryTokens.includes(kTok))) {
        score = 700;
      }

      if (score > bestScore) {
        bestScore = score;
        bestKeyword = kw;
      }
    }

    if (bestScore > 0) {
      group.codes.forEach((code, idx) => {
        candidates.push({
          code,
          label: group.label,
          matchedKeyword: bestKeyword,
          score: bestScore - idx * 5
        });
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const deduped = [];
  const seen = new Set();
  for (const item of candidates) {
    if (!seen.has(item.code)) {
      seen.add(item.code);
      deduped.push(item);
    }
  }
  return deduped;
}
