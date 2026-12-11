import { Link } from "react-router-dom";

const PublicFooter = () => (
    <footer className="site-footer">
        <div className="site-footer__inner">
            <div>
                <strong>Training &amp; Placement Cell</strong>
                <p>National Institute of Technology Agartala, Tripura</p>
            </div>
            <nav>
                <Link to="/notices">Notices</Link>
                <Link to="/placements">Placement stats</Link>
                <Link to="/login">Student login</Link>
                <Link to="/register">Create account</Link>
            </nav>
            <p className="site-footer__note">Internship listings are posted by partner companies and verified by the placement cell.</p>
        </div>
    </footer>
);

export default PublicFooter;
