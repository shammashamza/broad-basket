import { parseJson } from './utils.js';

export function serializeProduct(row, { admin = false } = {}) {
  if (!row) return null;
  const product = {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sku: row.sku,
    categoryId: row.category_id,
    category: row.category_id
      ? { id: row.category_id, name: row.category_name ?? '', slug: row.category_slug ?? '' }
      : null,
    description: row.description,
    details: row.details,
    priceCents: row.price_cents,
    comparePriceCents: row.compare_price_cents,
    stock: row.stock,
    status: row.status,
    featured: Boolean(row.featured),
    imageUrl: row.image_url,
    gallery: parseJson(row.gallery, []),
    tags: parseJson(row.tags, []),
    badge: row.badge,
    weightGrams: row.weight_grams,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    rating: Number(row.rating ?? 0),
    reviewCount: Number(row.review_count ?? 0),
    stockStatus: row.stock <= 0 ? 'out_of_stock' : row.stock <= (row.low_stock_threshold ?? 5) ? 'low_stock' : 'in_stock',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (admin) {
    product.costCents = row.cost_cents;
    product.lowStockThreshold = row.low_stock_threshold;
  }
  return product;
}

export function serializeCategory(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    status: row.status,
    productCount: Number(row.product_count ?? 0),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeOrder(row, items = null) {
  if (!row) return null;
  const order = {
    id: row.id,
    number: row.order_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    email: row.email,
    phone: row.phone,
    status: row.status,
    paymentStatus: row.payment_status,
    fulfillmentStatus: row.fulfillment_status,
    subtotalCents: row.subtotal_cents,
    discountCents: row.discount_cents,
    shippingCents: row.shipping_cents,
    taxCents: row.tax_cents,
    totalCents: row.total_cents,
    refundedCents: row.refunded_cents,
    currency: row.currency,
    couponCode: row.coupon_code,
    shippingMethod: row.shipping_method,
    shippingAddress: parseJson(row.shipping_address, {}),
    billingAddress: parseJson(row.billing_address, {}),
    paymentMethod: row.payment_method,
    notes: row.notes,
    adminNotes: row.admin_notes,
    trackingNumber: row.tracking_number,
    trackingUrl: row.tracking_url,
    carrier: row.carrier,
    placedAt: row.placed_at,
    updatedAt: row.updated_at,
    itemCount: Number(row.item_count ?? 0),
    returnCount: Number(row.return_count ?? 0),
  };
  if (items) {
    order.items = items.map((item) => ({
      id: item.id,
      productId: item.product_id,
      name: item.name,
      sku: item.sku,
      imageUrl: item.image_url,
      unitPriceCents: item.unit_price_cents,
      qty: item.qty,
      totalCents: item.total_cents,
    }));
  }
  return order;
}

export function serializeCustomer(row, { admin = false } = {}) {
  if (!row) return null;
  const customer = {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    status: row.status,
    marketingOptIn: Boolean(row.marketing_opt_in),
    orderCount: Number(row.order_count ?? 0),
    totalSpentCents: Number(row.total_spent_cents ?? 0),
    lastOrderAt: row.last_order_at,
    createdAt: row.created_at,
  };
  if (admin) {
    customer.notes = row.notes;
    customer.updatedAt = row.updated_at;
  }
  return customer;
}

export function serializeReview(row) {
  if (!row) return null;
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name ?? '',
    productImage: row.product_image ?? '',
    customerId: row.customer_id,
    name: row.name,
    email: row.email,
    rating: row.rating,
    title: row.title,
    body: row.body,
    status: row.status,
    adminReply: row.admin_reply,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeCoupon(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    type: row.type,
    value: row.value,
    minOrderCents: row.min_order_cents,
    usageLimit: row.usage_limit,
    usedCount: row.used_count,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
