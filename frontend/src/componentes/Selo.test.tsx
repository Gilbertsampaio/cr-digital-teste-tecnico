import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SEMAFORO } from '../status';
import { SeloStatus } from './Selo';

describe('SeloStatus', () => {
  it('mostra rótulo e tom do mapa, com ícone (a cor nunca vai sozinha)', () => {
    const { container } = render(<SeloStatus mapa={SEMAFORO} valor="VERMELHO" />);
    const selo = screen.getByText('Vermelho');
    expect(selo).toHaveClass('selo-critico');
    expect(container.querySelector('svg.selo-icone')).not.toBeNull();
  });

  it('valor desconhecido aparece cru em tom neutro', () => {
    render(<SeloStatus mapa={SEMAFORO} valor="ROXO" />);
    expect(screen.getByText('ROXO')).toHaveClass('selo-neutro');
  });

  it('sem valor mostra travessão', () => {
    render(<SeloStatus mapa={SEMAFORO} valor={null} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
