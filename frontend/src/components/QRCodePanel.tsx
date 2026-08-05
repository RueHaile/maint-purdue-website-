import { useState, useMemo, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../api/client';
import { card, input, label as lbl, btnPrimary, btnSecondary, muted } from '../styles/ui';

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
    const [qrTargetUrl, setQrTargetUrl] = useState<string | null>(null);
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
        setQrTargetUrl(null);
    };

    const handleEquipmentChange = (equipmentId: string) => {
        setSelectedEquipmentId(equipmentId);
        setQrImageUrl(null);
        setQrTargetUrl(null);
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
            setQrTargetUrl(res.headers['x-qr-target-url'] ?? null);
        } catch (err) {
            console.error(err);
            toast.error('Failed to generate QR code');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleCopyLink = () => {
        if (!qrTargetUrl) return;
        navigator.clipboard.writeText(qrTargetUrl)
            .then(() => toast.success('Link copied'))
            .catch(() => toast.error('Failed to copy link'));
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
        <div className={`${card} max-w-2xl flex flex-col gap-6`}>
            <div className="flex flex-col gap-3">
                <div>
                    <label htmlFor="qrLab" className={lbl}>Lab</label>
                    <select id="qrLab" value={selectedLabId} onChange={e => handleLabChange(e.target.value)} className={input}>
                        <option value="" disabled>Choose a lab</option>
                        {labs.map(lab => (
                            <option key={lab.id} value={lab.id}>{lab.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="qrEquipment" className={lbl}>Equipment</label>
                    <select id="qrEquipment" value={selectedEquipmentId} onChange={e => handleEquipmentChange(e.target.value)} disabled={!selectedLabId} className={input}>
                        <option value="" disabled>{selectedLabId ? 'Choose equipment' : 'Choose a lab first'}</option>
                        {equipmentOptions.map(eq => (
                            <option key={eq.id} value={eq.id}>{eq.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            <button type="button" className={`${btnPrimary} self-start`} onClick={handleGenerate} disabled={!selectedEquipmentId || isGenerating}>
                {isGenerating ? 'Generating...' : 'Generate QR Code'}
            </button>

            {qrImageUrl && (
                <div className="flex flex-col items-center gap-4 pt-2">
                    <img src={qrImageUrl} alt={`QR code for ${equipmentName || 'equipment'}`} width={240} height={240} className="rounded-lg border border-gray-200 p-3 bg-white" />
                    <button type="button" className={btnSecondary} onClick={handleDownload}>
                        Download PNG
                    </button>

                    {qrTargetUrl && (
                        <div className="w-full max-w-md flex flex-col items-center gap-2 text-center">
                            <p className={muted}>
                                Testing without a phone? Use this link — it's exactly what the QR code encodes.
                            </p>
                            <div className="flex gap-2 w-full">
                                <input type="text" readOnly value={qrTargetUrl} onFocus={e => e.target.select()} className={input} />
                                <button type="button" className={`${btnSecondary} flex-shrink-0`} onClick={handleCopyLink}>
                                    Copy Link
                                </button>
                            </div>
                            <a href={qrTargetUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 text-sm">
                                Open link in a new tab ↗
                            </a>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default QRCodePanel;
