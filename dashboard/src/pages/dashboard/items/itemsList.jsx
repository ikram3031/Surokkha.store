import ProductListView from '@/pages/dashboard/products/ProductListView';
import { getProductCollection } from '@/config/productCollections';

// Renders the Plexivia Store (PX) items product list via the shared ProductListView
const ItemsPage = ({ fixedCategory = null, pageTitle = null }) => (
  <ProductListView
    collectionConfig={getProductCollection('plexivia')}
    fixedCategory={fixedCategory}
    pageTitle={pageTitle}
  />
);

export default ItemsPage;
