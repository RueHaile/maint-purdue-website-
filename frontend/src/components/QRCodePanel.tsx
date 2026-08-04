import { useState, useMemo, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../api/client';

interface EquipmentOption {
    id: string;
    name: string;
}

interface LabOption {
    id: string;
    name: string;
    equipment: EquipmentOption[];
}

interface QRCodePanelProps {
    labs: LabOption[];
    defaultLabId?: string;
}

function QRCodePanel({ labs, defaultLabId }: QRCodePanelProps) {
    const [selectedLabId, setSelectedLabId] = useState<string>(defaultLabId || '');
    const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
    const objectUrlRef = useRef<string | null>(null);

    const equipmentOptions = useMemo(() => {
        return labs.find(lab => lab.id === selectedLabId)?.equipment || [];
    }, [labs, selectedLabId]);

    const equipmentName = equipmentOptions.find(eq => eq.id === selectedEquipmentId)?.name;

    // Revoke the previous object URL whenever we replace it or unmount, so we
    // don't leak blob URLs as the user generates codes for different equipment.
    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const handleLabChange = (labId: string) => {
        setSelectedLabId(labId);
        setSelectedEquipmentId('');
        setQrImageUrl(null);
    };

    const handleEquipmentChange = (equipmentId: string) => {
        setSelectedEquipmentId(equipmentId);
        setQrImageUrl(null);
    };

    const handleGenerate = async () => {
        if (!selectedEquipmentId) return;
        setIsGenerating(true);
        try {
            const res = await apiClient.get(`/api/qrcode/${selectedEquipmentId}`, { responseType: 'blob' });
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
            const url = URL.createObjectURL(res.data);
            objectUrlRef.current = url;
            setQrImageUrl(url);
        } catch (err) {
            console.error(err);
            toast.error('Failed to generate QR code');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownload = () => {
        if (!qrImageUrl) return;
        const a = document.createElement('a');
        a.href = qrImageUrl;
        a.download = `${(equipmentName || 'equipment').replace(/[^a-z0-9]+/gi, '_')}-qr.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
    };

    return (
        <div className="add-form-card">
            <div className="add-form-section">
                <div className="form-field">
                    <label htmlFor="qrLab">Lab</label>
                    <select id="qrLab" value={selectedLabId} onChange={e => handleLabChange(e.target.value)}>
                        <option value="" disabled>Choose a lab</option>
                        {labs.map(lab => (
                            <option key={lab.id} value={lab.id}>{lab.name}</option>
                        ))}
                    </select>
                </div>
                <div className="form-field">
                    <label htmlFor="qrEquipment">Equipment</label>
                    <select id="qrEquipment" value={selectedEquipmentId} onChange={e => handleEquipmentChange(e.target.value)} disabled={!selectedLabId}>
                        <option value="" disabled>{selectedLabId ? 'Choose equipment' : 'Choose a lab first'}</option>
                        {equipmentOptions.map(eq => (
                            <option key={eq.id} value={eq.id}>{eq.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            <button type="button" className="add-submit-button" onClick={handleGenerate} disabled={!selectedEquipmentId || isGenerating}>
                {isGenerating ? 'Generating...' : 'Generate QR Code'}
            </button>

            {qrImageUrl && (
                <div className="qr-preview">
                    <img src={qrImageUrl} alt={`QR code for ${equipmentName || 'equipment'}`} width={240} height={240} />
                    <button type="button" className="add-secondary-button" onClick={handleDownload}>
                        Download PNG
                    </button>
                </div>
            )}
        </div>
    );
}

export default QRCodePanel;
