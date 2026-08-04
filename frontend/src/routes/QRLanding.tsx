import { useEffect, useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import { useAuth } from '../context/authContext';

interface EquipmentDetails {
    id: string;
    name: string;
    labId: string;
}

function QRLanding() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const { user } = useAuth();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Equipment'} - Scan`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    // Students scanning the QR code go straight to reporting an incident —
    // they can file a report but can't log maintenance work or change the
    // equipment's status (both of those stay staff-only, enforced server-side).
    if (user?.role === 'STUDENT') {
        return <Navigate to={`/reportIncident/${equipmentId}`} replace />;
    }

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>
            <div className="dashboard-body">
                <div className="equipment">
                    <div className="equipment-header">
                        <h2>{eq.name}</h2>
                    </div>
                    <p className="add-form-section-hint">What would you like to do for this equipment?</p>
                    <div className="qr-landing-choices">
                        <Link to={`/addMaintenanceLog/${equipmentId}`} className="qr-landing-choice">
                            <span className="qr-landing-choice-number">1</span>
                            <span>Add Maintenance Log</span>
                        </Link>
                        <Link to={`/reportIncident/${equipmentId}`} className="qr-landing-choice">
                            <span className="qr-landing-choice-number">2</span>
                            <span>Report Incident</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default QRLanding;
