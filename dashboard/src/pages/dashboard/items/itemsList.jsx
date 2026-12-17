import ProductListView from '@/pages/dashboard/products/ProductListView';
import { ITEMS_COLLECTION_CONFIG } from '@/config/productCollections';

// Renders the legacy Items catalog list via the shared ProductListView
const ItemsPage = ({ fixedCategory = null, pageTitle = null }) => (
  <ProductListView
    collectionConfig={ITEMS_COLLECTION_CONFIG}
    fixedCategory={fixedCategory}
    pageTitle={pageTitle}
  />
);

export default ItemsPage;
