'use client';

import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';
import { useProfile } from '@/hooks/use-profile';

import { LeituraDoConvidado } from './LeituraDoConvidado';
import styles from './PainelDoConvidado.module.css';
import { VitrineDoApp } from './VitrineDoApp';

/**
 * Painel do perfil Free (tarefa 282): o mesmo acesso do modo convidado, com
 * o nome e a data que a pessoa já informou no perfil.
 */
export function PainelDoFree() {
  const { profile, loading } = useProfile();
  if (loading) return <p role="status">Abrindo o seu espaço…</p>;
  const nome = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={styles.noApp}>
      <VitrineDoApp
        modo="Perfil Free"
        titulo={
          profile?.first_name
            ? `${profile.first_name}, dê uma volta pelo seu céu`
            : 'Dê uma volta pelo seu céu'
        }
        texto="Comece pelo seu Sol, grátis. Tudo o que tem cadeado abre com o Lyra Journey."
        nivelDoTitulo="h2"
        destinoDosPlanos="/planos"
        segundaAcao={
          <Link
            href="/profile"
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            Ver meu perfil
          </Link>
        }
        leitura={
          <LeituraDoConvidado
            conta={{
              nome,
              dataDeNascimento: profile?.birth_date?.slice(0, 10) ?? '',
            }}
          />
        }
      />
    </div>
  );
}
