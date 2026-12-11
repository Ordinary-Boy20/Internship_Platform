import { Link } from "react-router-dom";
import "../public.scss";

const NotFound = () => (
    <main className="public-page not-found">
        <h1>Page not found</h1>
        <p className="muted">The page you are looking for does not exist or has moved.</p>
        <Link className="btn btn--primary" to="/">Back to home</Link>
    </main>
);

export default NotFound;
