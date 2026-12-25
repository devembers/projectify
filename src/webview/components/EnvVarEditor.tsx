import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { IconButton } from './IconButton.js';

export interface EnvVarDraft {
  key: string;
  value: string;
}

interface EnvVarEditorProps {
  envVars: Record<string, string>;
  onChange: (envVars: Record<string, string>) => void;
  pendingRef?: React.MutableRefObject<EnvVarDraft>;
}

export function EnvVarEditor({ envVars, onChange, pendingRef }: EnvVarEditorProps) {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');

  useEffect(() => {
    if (pendingRef) {
      pendingRef.current = { key: newKey, value: newValue };
    }
  }, [newKey, newValue, pendingRef]);

  const entries = Object.entries(envVars);

  const handleAdd = () => {
    const key = newKey.trim();
    if (!key) return;
    onChange({ ...envVars, [key]: newValue });
    setNewKey('');
    setNewValue('');
  };

  const handleRemove = (key: string) => {
    const next = { ...envVars };
    delete next[key];
    onChange(next);
  };

  const handleValueChange = (key: string, value: string) => {
    onChange({ ...envVars, [key]: value });
  };

  return (
    <div className="env-var-editor">
      {entries.length > 0 && (
        <div className="env-var-editor__list">
          {entries.map(([key, value]) => (
            <div key={key} className="env-var-editor__row">
              <span className="env-var-editor__key">{key}</span>
              <Input
                aria-label={`Value for ${key}`}
                className="min-h-(--action-size) font-mono text-sm"
                value={value}
                onChange={(e) => handleValueChange(key, e.target.value)}
              />
              <IconButton
                icon="close"
                danger
                title={`Remove ${key}`}
                onClick={() => handleRemove(key)}
              />
            </div>
          ))}
        </div>
      )}
      <div className="env-var-editor__add">
        <Input
          className="env-var-editor__add-key min-h-(--action-size) font-mono text-sm"
          aria-label="Variable name"
          placeholder="KEY"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <Input
          className="env-var-editor__add-value min-h-(--action-size) font-mono text-sm"
          aria-label="Variable value"
          placeholder="value"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <IconButton icon="add" title="Add variable" onClick={handleAdd} disabled={!newKey.trim()} />
      </div>
    </div>
  );
}
