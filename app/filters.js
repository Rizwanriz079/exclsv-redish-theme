export const budgets=['Under ₹1,000','₹1,000–1,499','₹1,500–1,999','₹2,000+']
export function matches(p,selected,price,stock){
 const tier=p.price<1000?0:p.price<1500?1:p.price<2000?2:3
 return (price===-1||price===tier)&&(selected.length?selected.some(i=>p.stock[i]>0):!stock||p.stock.some(n=>n>0))
}
