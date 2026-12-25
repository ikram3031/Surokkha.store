import { CategoryModel } from "../../common/models/category.model.js";
import { resolveStorefrontProductModel } from "../../common/utils/storefrontPublicPayload.js";

// Filters active categories down to those with at least one active product or non-empty child category
const filterNonEmptyCategories = (categories, usedIds) => {
  const activeSet = new Set(usedIds.map((id) => String(id)));
  const parentIds = new Set();
  for (const cat of categories) {
    if (cat.parent && activeSet.has(String(cat._id))) {
      parentIds.add(String(cat.parent));
    }
  }
  return categories.filter((cat) => activeSet.has(String(cat._id)) || parentIds.has(String(cat._id)));
};

// GET /api/v1/categories
export const getAllCategories = async (req, res) => {
  try {
    const [categories, ProductCollectionModel] = await Promise.all([
      CategoryModel.find({ isActive: { $ne: false } }).sort({ sortOrder: 1, name: 1 }).lean(),
      resolveStorefrontProductModel(req),
    ]);
    const activeProducts = await ProductCollectionModel.find({ isActive: true }).select("categories").lean();
    const usedIds = activeProducts.flatMap((p) => (Array.isArray(p.categories) ? p.categories : []));
    const filtered = req.query?.includeEmpty === "true"
      ? categories
      : filterNonEmptyCategories(categories, usedIds);
    res.json({ status: "success", data: filtered });
  } catch (err) {
    res.status(500).json({ status: "error", message: "Unable to retrieve categories" });
  }
};

// GET /api/v1/categories/:id
export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
    const filter = isObjectId ? { $or: [{ _id: id }, { slug: id }, { did: id }] } : { $or: [{ slug: id }, { did: id }] };
    const category = await CategoryModel.findOne(filter).lean();
    if (!category) {
      return res.status(404).json({ status: "error", message: "Category not found" });
    }
    res.json({ status: "success", data: category });
  } catch (err) {
    res.status(500).json({ status: "error", message: "Unable to retrieve category" });
  }
};
