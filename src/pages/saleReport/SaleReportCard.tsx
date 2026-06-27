// // import { useOutletContext } from "react-router-dom";

// import { useEffect, useState } from "react";
// import type { Product } from "../../types/Products";
// import { fetchProducts } from "../../services/ProductService";

// interface SaleReportCardProps {
//   // Define any props if needed in the future
//   filter:
//     | "daily-reports"
//     | "monthly-reports"
//     | "annual-reports"
//     | "on-demand-reports";
// }
// // interface SalesReportsOutletContext {
// //   searchTerm: string;
// // }
// function SaleReportCard({ filter }: SaleReportCardProps) {
//   // const { searchTerm } = useOutletContext<SalesReportsOutletContext>();
//   // You can implement the logic to fetch and display sales report data based on the filter prop and searchTerm if needed in the future.
//   const [products, setProducts] = useState<Product[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   useEffect(() => {
//     const loadProducts = async () => {
//       try {
//         const data = await fetchProducts();
//         setProducts(data);
//       } catch (error) {
//         console.error("Failed to fetch products:", error);
//         setError(
//           "Failed to load sales report data. Check the backend or CORS configuration.",
//         );
//       } finally {
//         setLoading(false);
//       }
//     };
//     loadProducts();
//   }, []);

//   const filteredProducts = products.filter(() => {
//     switch (filter) {
//       case "daily-reports":
//         // Implement logic to filter products for daily reports
//         return true; // Placeholder, replace with actual filtering logic
//       case "monthly-reports":
//         // Implement logic to filter products for monthly reports
//         return true; // Placeholder, replace with actual filtering logic
//       case "annual-reports":
//         // Implement logic to filter products for annual reports
//         return true; // Placeholder, replace with actual filtering logic
//       case "on-demand-reports":
//         // Implement logic to filter products for on-demand reports
//         return true; // Placeholder, replace with actual filtering logic
//       default:
//         return true;
//     }
//   });
//   if (loading) {
//     return (
//       <div className="loading-spinner">
//         <div className="spinner"></div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div
//         style={{
//           textAlign: "center",
//           padding: "40px 20px",
//           color: "#ef4444",
//         }}
//       >
//         <p>{error}</p>
//       </div>
//     );
//   }

//   return (
//     <div className="inventory-list" >
//       {filteredProducts.length === 0 ? (
//         <div
//           style={{
//             textAlign: "center",
//             padding: "40px 20px",
//             color: "#6b7280",
//           }}
//         >
//           <p>មិនមានទិន្នន័យលក់សម្រាប់របាយការណ៍នេះទេ</p>
//         </div>
//       ) : (
//         filteredProducts.map((product) => (
//           <div key={product.id} className="inventory-card">
//             <img
//               src={`https://localhost:7000${product.imageUrl}`}
//               alt={product.nameKhmer}
//               className="inventory-image"
//             />
//             <div className="inventory-info">
//               <div className="inventory-title">{product.nameKhmer}</div>
//               <div
//                 style={{
//                   fontSize: "12px",
//                   color: "#6b7280",
//                   marginBottom: "10px",
//                 }}
//               >
//                 {product.categoryEnglish}
//               </div>

//               <div className="stock-info">
//                 <div>
//                   <div style={{ fontSize: "12px", color: "#6b7280" }}>
//                     បរិមាណលក់
//                   </div>
//                   <div
//                     style={{
//                       fontSize: "18px",
//                       fontWeight: "700",
//                       color: "#1f2937",
//                     }}
//                   >
//                     {product.stock || 0}
//                   </div>
//                 </div>
//                 <div style={{ textAlign: "right" }}>
//                   <div style={{ fontSize: "12px", color: "#6b7280" }}>
//                     តម្លៃលក់
//                   </div>
//                   <div
//                     style={{
//                       fontSize: "18px",
//                       fontWeight: "700",
//                       color: "#10b981",
//                     }}
//                   >
//                     ${product.price?.toFixed(2) || "0.00"}
//                   </div>
//                 </div>
//               </div>

//               <div
//                 style={{
//                   marginTop: "15px",
//                   paddingTop: "15px",
//                   borderTop: "1px solid #e5e7eb",
//                 }}
//               >
//                 <div style={{ fontSize: "12px", color: "#6b7280" }}>
//                   ប្រាក់ចំណូលសរុប
//                 </div>
//                 <div
//                   style={{
//                     fontSize: "16px",
//                     fontWeight: "700",
//                     color: "#667eea",
//                   }}
//                 >
//                   ${((product.price || 0) * (product.stock || 0)).toFixed(2)}
//                 </div>
//               </div>
//             </div>
//           </div>
//         ))
//       )}
//     </div>
//   );
// }

// export default SaleReportCard;
