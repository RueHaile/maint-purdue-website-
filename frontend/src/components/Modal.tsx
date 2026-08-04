import type { ReactNode } from 'react';

interface ModalProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
}

// Reuses the .model-* classes already in App.css (Equipment.tsx's Change
// Status dialog uses the same ones) so every modal in the app looks and
// behaves the same way.
function Modal({ title, onClose, children }: ModalProps) {
    return (
        <div className="model-overlay">
            <div className="model-content">
                <div className="model-header">
                    <h3>{title}</h3>
                    <button type="button" className="model-close-button" onClick={onClose} aria-label="Close">×</button>
                </div>
                {children}
            </div>
        </div>
    );
}

export default Modal;
