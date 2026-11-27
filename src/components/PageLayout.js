import PublicHeader from "./PublicHeader";
import Footer from "./Footer";

export default function PageLayout({ children, title, description, kicker = "THE HORIZON FIELD GUIDE" }) {
  return <div className="hz-public"><PublicHeader/><main id="main-content" className="hz-container hz-page-main"><header className="hz-page-intro"><p className="hz-eyebrow"><span/>{kicker}</p><h1>{title}</h1>{description && <p>{description}</p>}</header>{children}</main><Footer/></div>;
}
