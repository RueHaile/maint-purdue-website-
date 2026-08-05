import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from 'react-hot-toast';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import { pageShell, pageBody, card, tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2 } from '../styles/ui';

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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!report) return <div className="flex-1 flex items-center justify-center text-red-600">Incident report not found.</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[
                    { to: `/equipment/${report.equipment.id}`, label: '← Back to Equipment' },
                    { to: '/', label: '← All Labs' },
                ]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={card}>
                        <h2 className={h2}>{report.title || 'Unnamed Incident Report'}</h2>
                    </div>

                    <div className={`${card} max-w-2xl ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Incident Report Details</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                <tr>
                                    <td className={`${tdCls} w-40 text-gray-500`}>Reported By</td>
                                    <td className={tdCls}>{report.user.fullName || report.user.email}</td>
                                </tr>
                                <tr>
                                    <td className={`${tdCls} w-40 text-gray-500`}>Date</td>
                                    <td className={tdCls}>{new Date(report.createdAt).toLocaleString()}</td>
                                </tr>
                                {report.description && (
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Description</td>
                                        <td className={tdCls}>{report.description}</td>
                                    </tr>
                                )}

                                {Object.entries(report.userDefinedDataFields || {}).map(([key, value]) => (
                                    <tr key={key}>
                                        <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                        <td className={tdCls}>{String(value)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default IncidentReportInfoPage;
