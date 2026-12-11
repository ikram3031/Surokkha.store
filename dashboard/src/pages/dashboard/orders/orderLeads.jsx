import { useOrderList } from './orderList/useOrderList';
import View2 from './orderList/View2';

// Order leads list: reuses the shared order table, quick view, status actions and edit-order flow scoped to isLead orders
const OrderLeads = () => {
  const list = useOrderList({ fetchData: true, orderType: 'lead' });
  return <View2 list={list} />;
};

export default OrderLeads;
