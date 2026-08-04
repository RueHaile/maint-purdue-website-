import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';

interface EquipmentRef {
    id: string;
    name: string;
    labId: string;
}

interface UserRef {
    id: string;
    email: string;
    fullName?: string | null;
}

interface IncidentReportDetails {
    id: string;
    title: string;
    description: string | null;
    userDefinedDataFields: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
    user: UserRef;
    equipment: EquipmentRef;
}

function IncidentReportInfoPage() {
    const { incidentId } = useParams<{ incidentId: string }>();
    const [report, setReport] = useState<IncidentReportDetails | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!incidentId) return;
        axios.get<IncidentReportDetails>(`http://localhost:3000/api/incidentReport/${incidentId}`)
            .then(res => {
                setReport(res.data);
                document.title = `${res.data.title || 'Incident Report'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [incidentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!report) return <div className="error-msg">Incident report not found.</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>Navigation</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    <Link to={`/equipment/${report.equipment.id}`}>← Back to Equipment</Link>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <Link to="/">← All Labs</Link>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="equipment">
                    <div className="equipment-header">
                        <h2>{report.title || 'Unnamed Incident Report'}</h2>
                    </div>

                    <div className="details-grid-container">
                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Incident Report Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="label-col">Reported By</td>
                                        <td>{report.user.fullName || report.user.email}</td>
                                    </tr>
                                    <tr>
                                        <td className="label-col">Date</td>
                                        <td>{new Date(report.createdAt).toLocaleString()}</td>
                                    </tr>
                                    {report.description && (
                                        <tr>
                                            <td className="label-col">Description</td>
                                            <td>{report.description}</td>
                                        </tr>
                                    )}

                                    {Object.entries(report.userDefinedDataFields || {}).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{String(value)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default IncidentReportInfoPage;
