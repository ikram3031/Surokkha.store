import { useParams } from 'react-router-dom';
import ProductListView from './ProductListView';
import { getProductCollection, useProductCollections } from '@/config/productCollections';

// Renders a site-wise product list via the shared ProductListView using route params or explicit API props
const ProductsPage = ({
  fixedCategory = null,
  pageTitle = null,
  collectionKey = 'shop',
  apiEndpoint = null,
  queryKey = null,
  addNewRoute = null,
  detailBaseRoute = null,
}) => {
  const { siteKey } = useParams();
  const { collections } = useProductCollections();
  const resolvedCollection = getProductCollection(siteKey || collectionKey, collections);

  return (
    <ProductListView
      collectionConfig={resolvedCollection}
      apiEndpoint={apiEndpoint}
      queryKey={queryKey}
      addNewRoute={addNewRoute}
      detailBaseRoute={detailBaseRoute}
      fixedCategory={fixedCategory}
      pageTitle={pageTitle}
    />
  );
};

export default ProductsPage;
