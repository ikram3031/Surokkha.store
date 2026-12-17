import { useParams } from 'react-router-dom';
import ProductListView from './ProductListView';
import { getProductCollection } from '@/config/productCollections';

// Renders the Shop (SH) or parameterized storefront product list via the shared ProductListView
const ProductsPage = ({ fixedCategory = null, pageTitle = null, collectionKey = 'shop' }) => {
  const { siteKey } = useParams();
  const resolvedCollection = getProductCollection(siteKey || collectionKey);

  return (
    <ProductListView
      collectionConfig={resolvedCollection}
      fixedCategory={fixedCategory}
      pageTitle={pageTitle}
    />
  );
};

export default ProductsPage;
