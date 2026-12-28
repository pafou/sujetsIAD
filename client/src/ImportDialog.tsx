import type { ImportMode } from './api';
import type { ExportFile } from './exportFile';
import { Modal } from './Modal';

export interface PendingImport { fileName: string; data: ExportFile; jalons: number }

export function ImportDialog({ pending, nbThemes, nbSujets, busy, onClose, onImport }: {
  pending: PendingImport; nbThemes: number; nbSujets: number; busy: boolean;
  onClose: () => void; onImport: (mode: ImportMode) => void;
}) {
  const { fileName, data, jalons } = pending;
  return (
    <Modal title="Importer des données" onClose={onClose}>
      <div className="dlg-body">
        <p style={{ margin: 0 }}>
          Fichier <strong>{fileName}</strong> : {data.themes.length} thème(s), {data.sujets.length} sujet(s).<br />
          Données actuelles : {nbThemes} thème(s), {nbSujets} sujet(s).
          {jalons > 0 && <><br />Les {jalons} jalon(s) du fichier ne seront pas importés.</>}
        </p>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--grey)' }}>
          <strong>Fusionner</strong> : ajoute les thèmes et sujets du fichier et met à jour ceux qui existent déjà (même identifiant).<br />
          <strong>Remplacer</strong> : efface toutes les données actuelles.
        </p>
      </div>
      <div className="dlg-foot">
        <button type="button" className="btn ghost small left" onClick={onClose}>Annuler</button>
        <button type="button" className="btn danger small" disabled={busy} onClick={() => onImport('remplacer')}>Remplacer</button>
        <button type="button" className="btn small" disabled={busy} onClick={() => onImport('fusionner')}>Fusionner</button>
      </div>
    </Modal>
  );
}
