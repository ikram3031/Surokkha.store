const FIRST_NAMES = [
  'MD Junaed', 'Ibrahim Musa', 'Sarwar Atik', 'Arif Ahmed', 'Injamul Hossen',
  'মুফতি আকরাম হুসাইন', 'আল মামুন শাওন', 'তানভীর আহমেদ চৌধুরী', 'রাকিবুল ইসলাম',
  'মেহেদী হাসান সজীব', 'নুসরাত জাহান মিম', 'সাদিয়া আফরিন', 'ফাহিম মুনতাসির',
  'Ashraful Alam', 'Kamrul Hasan', 'Mahmudul Hasan', 'Nayeem Islam', 'Sabbir Rahman',
  'Tariqul Islam', 'Farhan Sadik', 'Rafiqul Islam', 'Zahidul Karim', 'Shafiqur Rahman',
  'Tasnim Tabassum', 'Maliha Rahman', 'Fariha Chowdhury', 'Nafisa Anjum', 'Sumaiya Akter',
];

const LAST_NAMES = [
  'Khan', 'Rahman', 'Hossain', 'Ahmed', 'Islam', 'Chowdhury', 'Sarkar', 'Talukder',
  'Bhuiyan', 'Miah', 'Uddin', 'Sikder', 'আহমেদ', 'হোসেন', 'চৌধুরী', 'ইসলাম',
];

const CITIES = ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Cumilla', 'Gazipur', 'Narayanganj'];
const AREAS = ['Mirpur', 'Dhanmondi', 'Uttara', 'Banani', 'Mohammadpur', 'Badda', 'Agrabad', 'Zindabazar'];
const CATEGORIES = [
  { _id: 'cat-1', id: 'cat-1', did: 'CAT-001', name: 'Protection', slug: 'protection', description: 'Daily protection essentials', imageUrl: 'https://picsum.photos/seed/cat-1/300/300', parent: null },
  { _id: 'cat-2', id: 'cat-2', did: 'CAT-002', name: 'Lubricants & Gels', slug: 'lubricants-gels', description: 'Water-based & soothing gels', imageUrl: 'https://picsum.photos/seed/cat-2/300/300', parent: null },
  { _id: 'cat-3', id: 'cat-3', did: 'CAT-003', name: 'Combo Packs', slug: 'combo-packs', description: 'Value bundles & trial packs', imageUrl: 'https://picsum.photos/seed/cat-3/300/300', parent: null },
  { _id: 'cat-4', id: 'cat-4', did: 'CAT-004', name: 'Delay & Care', slug: 'delay-care', description: 'Long-lasting care formulas', imageUrl: 'https://picsum.photos/seed/cat-4/300/300', parent: null },
  { _id: 'cat-5', id: 'cat-5', did: 'CAT-005', name: 'Wellness Kits', slug: 'wellness-kits', description: 'Complete couples wellness kits', imageUrl: 'https://picsum.photos/seed/cat-5/300/300', parent: null },
  { _id: 'cat-6', id: 'cat-6', did: 'CAT-006', name: 'Personal Hygiene', slug: 'personal-hygiene', description: 'Intimate hygiene & wipes', imageUrl: 'https://picsum.photos/seed/cat-6/300/300', parent: null },
];

const BRANDS = [
  { _id: 'brd-1', id: 'brd-1', did: 'BRD-001', name: 'Durex', slug: 'durex', imageUrl: 'https://picsum.photos/seed/brd-1/200/200' },
  { _id: 'brd-2', id: 'brd-2', did: 'BRD-002', name: 'MO', slug: 'mo', imageUrl: 'https://picsum.photos/seed/brd-2/200/200' },
  { _id: 'brd-3', id: 'brd-3', did: 'BRD-003', name: 'Skore', slug: 'skore', imageUrl: 'https://picsum.photos/seed/brd-3/200/200' },
  { _id: 'brd-4', id: 'brd-4', did: 'BRD-004', name: 'Manforce', slug: 'manforce', imageUrl: 'https://picsum.photos/seed/brd-4/200/200' },
  { _id: 'brd-5', id: 'brd-5', did: 'BRD-005', name: 'Carex', slug: 'carex', imageUrl: 'https://picsum.photos/seed/brd-5/200/200' },
  { _id: 'brd-6', id: 'brd-6', did: 'BRD-006', name: 'Surokkha', slug: 'surokkha', imageUrl: 'https://picsum.photos/seed/brd-6/200/200' },
];

const PRODUCT_BASES = [
  'Extra Time Ultra Thin', 'Multi-Texture Ribbed', 'Invisible Super Thin', 'Classic Natural',
  'Aloe Vera Soothing Gel', 'Strawberry Silk Gel', 'Longlast Comfort Pack', 'Couples Trial Box',
  'Sensitive Care Edition', 'Aqua Glide Lubricant', 'Night Comfort Special', 'Double Protection Combo',
  'Premium Velvet Pack', 'Mint Fresh Cooling Gel', 'Signature Mega Saver', 'Travel Essentials Kit',
];

const PACK_SIZES = ['3 Pcs', '6 Pcs', '10 Pcs', '12 Pcs', '20 Pcs', '50ml', '100ml', 'Value Box'];
const ORDER_STATUSES = ['completed', 'completed', 'completed', 'processing', 'pending', 'shipped', 'hold', 'cancelled', 'return'];

const SEED_SITES = [
  {
    _id: 'sandbox-site-ssh',
    slug: 'ssh',
    name: 'Surokkha Shop',
    domain: 'surokkha.shop',
    sourceType: 'Primary',
    catalogCollection: 'products',
    status: 'active',
    orderPrefix: 'SH',
    pixel: { pixelId: '104928374610293', capiEnabled: true, testEventCode: '' },
    branding: { primaryLogo: '', darkLogo: '', favicon: '' },
    contact: { email: 'support@surokkha.shop', phone: '+880 1700-111111', whatsappNumber: '8801700111111', address: 'Dhaka, Bangladesh' },
  },
  {
    _id: 'sandbox-site-sst',
    slug: 'sst',
    name: 'Surokkha Store',
    domain: 'surokkhastore.shop',
    sourceType: 'Storefront',
    catalogCollection: 'store_products',
    status: 'active',
    orderPrefix: 'SST',
    pixel: { pixelId: '205839475829104', capiEnabled: true, testEventCode: '' },
    branding: { primaryLogo: '', darkLogo: '', favicon: '' },
    contact: { email: 'support@surokkhastore.shop', phone: '+880 1700-222222', whatsappNumber: '8801700222222', address: 'Dhaka, Bangladesh' },
  },
  {
    _id: 'sandbox-site-kkt',
    slug: 'kkt',
    name: 'KawaiiKutir',
    domain: 'kawaiikutir.shop',
    sourceType: 'White Label',
    catalogCollection: 'kawaii_products',
    status: 'active',
    orderPrefix: 'KKT',
    pixel: { pixelId: '309485710293847', capiEnabled: true, testEventCode: '' },
    branding: { primaryLogo: '', darkLogo: '', favicon: '' },
    contact: { email: 'support@kawaiikutir.shop', phone: '+880 1700-333333', whatsappNumber: '8801700333333', address: 'Dhaka, Bangladesh' },
  },
  {
    _id: 'sandbox-site-str',
    slug: 'str',
    name: 'Surokkha Journal',
    domain: 'surokkha.store',
    sourceType: 'White Label',
    catalogCollection: 'items',
    status: 'active',
    orderPrefix: 'STR',
    pixel: { pixelId: '', enabled: false, capiEnabled: false, testEventCode: '' },
    branding: { primaryLogo: '', darkLogo: '', favicon: '' },
    contact: { email: 'hello@surokkha.store', phone: '+880 1700-444444', whatsappNumber: '8801700444444', address: 'Dhaka, Bangladesh' },
  },
];

// Returns a deterministic pseudo-random integer in [0, max - 1]
const seededInt = (seed, max) => Math.abs((seed * 1103515245 + 12345) >> 16) % max;

// Builds 100 realistic products for a given catalog collection key
const buildCollectionProducts = (collectionKey, prefix, count = 100) => {
  const list = [];
  for (let i = 1; i <= count; i++) {
    const category = CATEGORIES[i % CATEGORIES.length];
    const brand = BRANDS[i % BRANDS.length];
    const baseName = PRODUCT_BASES[i % PRODUCT_BASES.length];
    const packSize = PACK_SIZES[Math.floor(i / PRODUCT_BASES.length) % PACK_SIZES.length];
    const title = `${brand.name} ${baseName} (${packSize})`;
    const regularPrice = 250 + (i % 15) * 120;
    const hasOffer = i % 3 !== 0;
    const offerPrice = hasOffer ? regularPrice - ((i % 4) + 1) * 30 : null;
    const stock = i % 17 === 0 ? 0 : (i % 9) * 14 + 5;
    const slug = `${collectionKey}-${brand.slug}-${i}`;
    const imgUrl = `https://picsum.photos/seed/${collectionKey}-${i}/600/600`;
    list.push({
      _id: `sbx-${collectionKey}-${i}`,
      id: `sbx-${collectionKey}-${i}`,
      title,
      name: title,
      slug,
      sku: `${prefix}-${String(i).padStart(4, '0')}`,
      category,
      categories: [category.did],
      brand: [brand.did],
      price: regularPrice,
      regularPrice,
      offerPrice,
      salePrice: offerPrice ?? regularPrice,
      discountPrice: offerPrice ?? regularPrice,
      stock,
      stockAmount: stock,
      stockQuantity: stock,
      stockStatus: stock > 0 ? 'instock' : 'outofstock',
      quantity: stock,
      status: i % 11 === 0 ? 'draft' : 'published',
      isActive: true,
      imageUrl: imgUrl,
      thumbnailUrl: imgUrl,
      image: imgUrl,
      thumbnail: imgUrl,
      images: [imgUrl, `https://picsum.photos/seed/${collectionKey}-${i}-alt/600/600`],
      shortDescription: `${title} — ${category.name} by ${brand.name}.`,
      description: `Authentic ${title} from ${brand.name} in the ${category.name} category.`,
      sitePrefix: prefix,
      catalogCollection: collectionKey,
      createdAt: new Date(Date.now() - i * 3600 * 1000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - i * 3600 * 1000 * 2).toISOString(),
    });
  }
  return list;
};

// Builds ~260 unique customer profiles used to generate integrated orders and members
const buildCustomerPool = (count = 260) => {
  const prefixes = ['017', '018', '019', '016', '015', '013'];
  const pool = [];
  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = i % 3 === 0 ? '' : ` ${LAST_NAMES[(i * 7) % LAST_NAMES.length]}`;
    const fullName = `${first}${last}`.trim();
    const phone = `${prefixes[i % prefixes.length]}${String(10000000 + ((i * 7919) % 89999999)).padStart(8, '0')}`;
    const city = CITIES[i % CITIES.length];
    const area = AREAS[i % AREAS.length];
    pool.push({
      _id: `sbx-cust-${i + 1}`,
      id: `sbx-cust-${i + 1}`,
      did: `CUS-${String(i + 1).padStart(4, '0')}`,
      firstName: first,
      lastName: last.trim(),
      fullName,
      phone,
      email: `customer${i + 1}@demo.surokkha.test`,
      city,
      area,
      address: `House ${(i % 50) + 1}, Road ${(i % 20) + 1}, ${area}, ${city}`,
      isActive: true,
      createdAt: new Date(Date.now() - (count - i) * 86400000 * 0.5).toISOString(),
      totalOrders: 0,
      totalSpent: 0,
      completedOrders: 0,
    });
  }
  return pool;
};

// Builds 1000 orders (700 regular + 300 custom) and computes returning-customer counts
const buildOrdersAndIntegrate = (customers, productsByCollection) => {
  const allProducts = [
    ...productsByCollection.products.slice(0, 20),
    ...productsByCollection.store_products.slice(0, 20),
    ...productsByCollection.plexi_products.slice(0, 20),
  ];
  const orders = [];
  const totalOrders = 1000;
  const regularCount = 700;

  for (let i = 0; i < totalOrders; i++) {
    const isCustom = i >= regularCount;
    const custIdx = i < 120 ? i % 40 : seededInt(i + 17, customers.length);
    const customer = customers[custIdx];
    const site = SEED_SITES[i % SEED_SITES.length];
    const seq = isCustom ? i - regularCount + 1 : i + 1;
    const orderNumber = isCustom ? `CU${String(1000 + seq)}` : `${site.orderPrefix}${String(1000 + seq)}`;
    const status = i % 5 === 0 ? 'completed' : ORDER_STATUSES[seededInt(i + 3, ORDER_STATUSES.length)];
    const prod = allProducts[i % allProducts.length];
    const qty = (i % 3) + 1;
    const unitPrice = prod.price;
    const deliveryCharge = customer.city === 'Dhaka' ? 70 : 120;
    const subtotal = unitPrice * qty;
    const total = subtotal + deliveryCharge;
    const paymentStatus = status === 'completed' ? 'paid' : status === 'cancelled' ? 'canceled' : i % 4 === 0 ? 'partial' : 'pending';
    const paidAmount = paymentStatus === 'paid' ? total : paymentStatus === 'partial' ? Math.round(total * 0.4) : 0;
    const createdAt = new Date(Date.now() - i * 45 * 60 * 1000).toISOString();

    customer.totalOrders += 1;
    customer.totalSpent += total;
    if (status === 'completed') customer.completedOrders += 1;

    orders.push({
      _id: `sbx-ord-${i + 1}`,
      id: `sbx-ord-${i + 1}`,
      orderNumber,
      orderType: isCustom ? 'custom' : 'regular',
      isCustomOrder: isCustom,
      siteSlug: site.slug,
      siteName: site.name,
      status,
      paymentStatus,
      paidAmount,
      active: true,
      customer: {
        _id: customer._id,
        id: customer._id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        did: customer.did,
      },
      billingInfo: {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        city: customer.city,
        area: customer.area,
      },
      shippingInfo: {
        fullName: customer.fullName,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        area: customer.area,
      },
      items: [
        {
          productId: prod._id,
          name: prod.title,
          title: prod.title,
          sku: prod.sku,
          quantity: qty,
          price: unitPrice,
          total: subtotal,
          image: prod.image,
        },
      ],
      totals: {
        subtotal,
        deliveryCharge,
        discount: 0,
        total,
      },
      totalAmount: total,
      orderNotes: i % 4 === 0 ? 'Call before delivery' : i % 7 === 0 ? 'Deliver after 5 PM' : '',
      courier: status === 'shipped' || status === 'completed' ? { provider: 'pathao', consignmentId: `PTH-${100000 + i}` } : null,
      createdAt,
      updatedAt: createdAt,
    });
  }

  return orders;
};

// Recomputes previousDeliveredOrders and isReturningCustomer across all sandbox orders
export const annotateSandboxReturningCustomers = (orders) => {
  const completedByPhone = new Map();
  for (const o of orders) {
    if (!o.active || o.status !== 'completed') continue;
    const key = String(o.billingInfo?.phone || o.shippingInfo?.phone || '').replace(/\D/g, '').slice(-10);
    if (key.length !== 10) continue;
    if (!completedByPhone.has(key)) completedByPhone.set(key, new Set());
    completedByPhone.get(key).add(o._id);
  }
  return orders.map((o) => {
    const key = String(o.billingInfo?.phone || o.shippingInfo?.phone || '').replace(/\D/g, '').slice(-10);
    const set = completedByPhone.get(key);
    const prev = set ? [...set].filter((id) => id !== o._id).length : 0;
    return {
      ...o,
      previousDeliveredOrders: prev,
      isReturningCustomer: prev > 0,
    };
  });
};

// Builds registered member accounts linked to the seeded customer pool
const buildMembersFromCustomers = (customers, count = 90) =>
  customers.slice(0, count).map((c, idx) => ({
    _id: `sbx-mem-${idx + 1}`,
    id: `sbx-mem-${idx + 1}`,
    did: `MEM-${String(idx + 1).padStart(4, '0')}`,
    firstName: c.firstName,
    lastName: c.lastName,
    fullName: c.fullName,
    name: c.fullName,
    email: c.email,
    phone: c.phone,
    role: 'Customer',
    status: 'active',
    isActive: true,
    totalOrders: c.totalOrders,
    totalSpent: c.totalSpent,
    completedOrders: c.completedOrders,
    createdAt: c.createdAt,
  }));

// Creates the complete in-memory demo dataset on first access
export const createSandboxDataset = () => {
  const siteSkuPrefix = (collectionName, fallbackCode) => {
    const matched = SEED_SITES.find((s) => s.catalogCollection === collectionName);
    return String(matched?.storePrefix || matched?.slug || fallbackCode || 'ST').trim().toUpperCase();
  };
  const collections = {
    products: buildCollectionProducts('products', siteSkuPrefix('products', 'PR'), 100),
    store_products: buildCollectionProducts('store_products', siteSkuPrefix('store_products', 'ST'), 100),
    plexi_products: buildCollectionProducts('plexi_products', siteSkuPrefix('plexi_products', 'PX'), 100),
    items: buildCollectionProducts('items', 'IT', 100),
  };
  const customers = buildCustomerPool(260);
  const rawOrders = buildOrdersAndIntegrate(customers, collections);
  const orders = annotateSandboxReturningCustomers(rawOrders);
  const members = buildMembersFromCustomers(customers, 90);
  return {
    sites: SEED_SITES.map((s) => structuredClone(s)),
    categories: CATEGORIES.map((c) => structuredClone(c)),
    brands: BRANDS.map((b) => structuredClone(b)),
    collections,
    customers,
    members,
    orders,
  };
};
