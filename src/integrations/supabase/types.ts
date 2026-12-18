export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ajustes: {
        Row: {
          categoria: string
          created_at: string
          descricao: string
          id: string
          linha_negocio: string
          mes: number
          safra_ano: number
          updated_at: string
          user_email: string | null
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          descricao: string
          id?: string
          linha_negocio: string
          mes: number
          safra_ano: number
          updated_at?: string
          user_email?: string | null
          user_id?: string
          valor?: number
        }
        Update: {
          categoria?: string
          created_at?: string
          descricao?: string
          id?: string
          linha_negocio?: string
          mes?: number
          safra_ano?: number
          updated_at?: string
          user_email?: string | null
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      bp_dre_conta_map: {
        Row: {
          conta: string
          created_at: string
          demonstrativo: string
          descricao: string | null
          id: string
          is_prefixo: boolean
          linha: string
          ordem_exibicao: number
          secao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conta: string
          created_at?: string
          demonstrativo: string
          descricao?: string | null
          id?: string
          is_prefixo?: boolean
          linha: string
          ordem_exibicao?: number
          secao?: string | null
          updated_at?: string
        }
        Update: {
          conta?: string
          created_at?: string
          demonstrativo?: string
          descricao?: string | null
          id?: string
          is_prefixo?: boolean
          linha?: string
          ordem_exibicao?: number
          secao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bp_dre_empresas: {
        Row: {
          aliases: string[]
          contador_documento: string | null
          contador_nome: string | null
          created_at: string
          id: string
          nome: string
          responsavel_documento: string | null
          responsavel_nome: string | null
          rodape_texto: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          contador_documento?: string | null
          contador_nome?: string | null
          created_at?: string
          id?: string
          nome: string
          responsavel_documento?: string | null
          responsavel_nome?: string | null
          rodape_texto?: string | null
          updated_at?: string
        }
        Update: {
          aliases?: string[]
          contador_documento?: string | null
          contador_nome?: string | null
          created_at?: string
          id?: string
          nome?: string
          responsavel_documento?: string | null
          responsavel_nome?: string | null
          rodape_texto?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bp_dre_importacoes: {
        Row: {
          ano: number
          arquivo: string
          created_at: string
          empresa_id: string
          id: string
          mes: number
          total_linhas: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          arquivo: string
          created_at?: string
          empresa_id: string
          id?: string
          mes: number
          total_linhas?: number
          user_id?: string
        }
        Update: {
          ano?: number
          arquivo?: string
          created_at?: string
          empresa_id?: string
          id?: string
          mes?: number
          total_linhas?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bp_dre_importacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "bp_dre_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      bp_dre_lancamentos: {
        Row: {
          ano: number
          anterior: number
          conta: string
          creditos: number
          debitos: number
          descricao: string | null
          empresa_id: string
          id: number
          importacao_id: string
          mes: number
          reduzido: string | null
          saldo_atual: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          anterior?: number
          conta: string
          creditos?: number
          debitos?: number
          descricao?: string | null
          empresa_id: string
          id?: number
          importacao_id: string
          mes: number
          reduzido?: string | null
          saldo_atual?: number
        }
        Update: {
          ano?: number
          anterior?: number
          conta?: string
          creditos?: number
          debitos?: number
          descricao?: string | null
          empresa_id?: string
          id?: number
          importacao_id?: string
          mes?: number
          reduzido?: string | null
          saldo_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "bp_dre_lancamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "bp_dre_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bp_dre_lancamentos_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "bp_dre_importacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes: {
        Row: {
          id: boolean
          safra_start_month: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          safra_start_month?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          safra_start_month?: number
          updated_at?: string
        }
        Relationships: []
      }
      conta_map: {
        Row: {
          categoria: string
          conta: string
          created_at: string
          descricao: string | null
          id: string
          is_prefixo: boolean
        }
        ComputedFields: never
        Insert: {
          categoria: string
          conta: string
          created_at?: string
          descricao?: string | null
          id?: string
          is_prefixo?: boolean
        }
        Update: {
          categoria?: string
          conta?: string
          created_at?: string
          descricao?: string | null
          id?: string
          is_prefixo?: boolean
        }
        Relationships: []
      }
      custo_map: {
        Row: {
          created_at: string
          id: string
          linha_negocio: string
          nomecusto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          linha_negocio: string
          nomecusto: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          linha_negocio?: string
          nomecusto?: string
          updated_at?: string
        }
        Relationships: []
      }
      estoque_bovinos: {
        Row: {
          arquivo_origem: string | null
          categoria: string
          codigo_conta: string | null
          competencia: string
          depreciacao_acumulada: number
          depreciacao_mes: number
          id: string
          importado_em: string
          ordem: number
          quantidade: number
          regime: string
          sexo: string | null
          valor_contabil: number
          valor_por_cabeca: number
        }
        ComputedFields: never
        Insert: {
          arquivo_origem?: string | null
          categoria: string
          codigo_conta?: string | null
          competencia: string
          depreciacao_acumulada?: number
          depreciacao_mes?: number
          id?: string
          importado_em?: string
          ordem?: number
          quantidade?: number
          regime: string
          sexo?: string | null
          valor_contabil?: number
          valor_por_cabeca?: number
        }
        Update: {
          arquivo_origem?: string | null
          categoria?: string
          codigo_conta?: string | null
          competencia?: string
          depreciacao_acumulada?: number
          depreciacao_mes?: number
          id?: string
          importado_em?: string
          ordem?: number
          quantidade?: number
          regime?: string
          sexo?: string | null
          valor_contabil?: number
          valor_por_cabeca?: number
        }
        Relationships: []
      }
      hedge_agricola: {
        Row: {
          bolsa_venda_fisico: number | null
          commodity: string | null
          finalizado: boolean | null
          id: string
          mes: string | null
          modelo: string | null
          ordem: number | null
          pct_em_aberto: number | null
          pct_travado: number | null
          preco_atual_b3: number | null
          preco_final_basis_atual: number | null
          preco_final_basis_medio: number | null
          preco_fixado_b3: number | null
          relatorio_id: string
          resultado_bolsa: number | null
          resultado_por_saca: number | null
          sacas_planejadas: number | null
          sacas_protegidas: number | null
          safra: number | null
          tipo: string
          valor_final_saca: number | null
          valor_projetado_saca: number | null
        }
        ComputedFields: never
        Insert: {
          bolsa_venda_fisico?: number | null
          commodity?: string | null
          finalizado?: boolean | null
          id?: string
          mes?: string | null
          modelo?: string | null
          ordem?: number | null
          pct_em_aberto?: number | null
          pct_travado?: number | null
          preco_atual_b3?: number | null
          preco_final_basis_atual?: number | null
          preco_final_basis_medio?: number | null
          preco_fixado_b3?: number | null
          relatorio_id: string
          resultado_bolsa?: number | null
          resultado_por_saca?: number | null
          sacas_planejadas?: number | null
          sacas_protegidas?: number | null
          safra?: number | null
          tipo?: string
          valor_final_saca?: number | null
          valor_projetado_saca?: number | null
        }
        Update: {
          bolsa_venda_fisico?: number | null
          commodity?: string | null
          finalizado?: boolean | null
          id?: string
          mes?: string | null
          modelo?: string | null
          ordem?: number | null
          pct_em_aberto?: number | null
          pct_travado?: number | null
          preco_atual_b3?: number | null
          preco_final_basis_atual?: number | null
          preco_final_basis_medio?: number | null
          preco_fixado_b3?: number | null
          relatorio_id?: string
          resultado_bolsa?: number | null
          resultado_por_saca?: number | null
          sacas_planejadas?: number | null
          sacas_protegidas?: number | null
          safra?: number | null
          tipo?: string
          valor_final_saca?: number | null
          valor_projetado_saca?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hedge_agricola_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      hedge_boi_abates: {
        Row: {
          animais: number | null
          data_abate: string
          eficiencia: number | null
          id: string
          mes_referencia: string
          numero: number | null
          preco_projetado: number | null
          preco_realizado: number | null
          relatorio_id: string
          resultado_por_arroba: number | null
        }
        ComputedFields: never
        Insert: {
          animais?: number | null
          data_abate: string
          eficiencia?: number | null
          id?: string
          mes_referencia: string
          numero?: number | null
          preco_projetado?: number | null
          preco_realizado?: number | null
          relatorio_id: string
          resultado_por_arroba?: number | null
        }
        Update: {
          animais?: number | null
          data_abate?: string
          eficiencia?: number | null
          id?: string
          mes_referencia?: string
          numero?: number | null
          preco_projetado?: number | null
          preco_realizado?: number | null
          relatorio_id?: string
          resultado_por_arroba?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hedge_boi_abates_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      hedge_boi_estrategias: {
        Row: {
          contratos: number | null
          estrategia: string | null
          gatilho: number | null
          id: string
          pct: number | null
          piso: number | null
          piso_inferior: number | null
          preco_trava: number | null
          relatorio_id: string
          teto: number | null
        }
        ComputedFields: never
        Insert: {
          contratos?: number | null
          estrategia?: string | null
          gatilho?: number | null
          id?: string
          pct?: number | null
          piso?: number | null
          piso_inferior?: number | null
          preco_trava?: number | null
          relatorio_id: string
          teto?: number | null
        }
        Update: {
          contratos?: number | null
          estrategia?: string | null
          gatilho?: number | null
          id?: string
          pct?: number | null
          piso?: number | null
          piso_inferior?: number | null
          preco_trava?: number | null
          relatorio_id?: string
          teto?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hedge_boi_estrategias_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      hedge_boi_posicao: {
        Row: {
          animais_abatidos: number | null
          animais_em_aberto: number | null
          animais_plan_compra: number | null
          animais_plan_recria: number | null
          animais_planejado: number | null
          arrobas_abatidas: number | null
          arrobas_em_aberto: number | null
          arrobas_plan_compra: number | null
          arrobas_plan_recria: number | null
          arrobas_planejado: number | null
          arrobas_protegidas: number | null
          id: string
          mes: string
          mtm: number | null
          pct_em_aberto: number | null
          pct_travado: number | null
          preco_atual_b3: number | null
          preco_fixado_b3: number | null
          relatorio_id: string
          resultado: number | null
          resultado_abate: number | null
          resultado_total: number | null
          rolagem_1: number | null
          rolagem_2: number | null
          rolagem_3: number | null
          safra: number
        }
        ComputedFields: never
        Insert: {
          animais_abatidos?: number | null
          animais_em_aberto?: number | null
          animais_plan_compra?: number | null
          animais_plan_recria?: number | null
          animais_planejado?: number | null
          arrobas_abatidas?: number | null
          arrobas_em_aberto?: number | null
          arrobas_plan_compra?: number | null
          arrobas_plan_recria?: number | null
          arrobas_planejado?: number | null
          arrobas_protegidas?: number | null
          id?: string
          mes: string
          mtm?: number | null
          pct_em_aberto?: number | null
          pct_travado?: number | null
          preco_atual_b3?: number | null
          preco_fixado_b3?: number | null
          relatorio_id: string
          resultado?: number | null
          resultado_abate?: number | null
          resultado_total?: number | null
          rolagem_1?: number | null
          rolagem_2?: number | null
          rolagem_3?: number | null
          safra: number
        }
        Update: {
          animais_abatidos?: number | null
          animais_em_aberto?: number | null
          animais_plan_compra?: number | null
          animais_plan_recria?: number | null
          animais_planejado?: number | null
          arrobas_abatidas?: number | null
          arrobas_em_aberto?: number | null
          arrobas_plan_compra?: number | null
          arrobas_plan_recria?: number | null
          arrobas_planejado?: number | null
          arrobas_protegidas?: number | null
          id?: string
          mes?: string
          mtm?: number | null
          pct_em_aberto?: number | null
          pct_travado?: number | null
          preco_atual_b3?: number | null
          preco_fixado_b3?: number | null
          relatorio_id?: string
          resultado?: number | null
          resultado_abate?: number | null
          resultado_total?: number | null
          rolagem_1?: number | null
          rolagem_2?: number | null
          rolagem_3?: number | null
          safra?: number
        }
        Relationships: [
          {
            foreignKeyName: "hedge_boi_posicao_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      hedge_boi_vencimentos: {
        Row: {
          contratos: number | null
          id: string
          preco_medio: number | null
          relatorio_id: string
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          contratos?: number | null
          id?: string
          preco_medio?: number | null
          relatorio_id: string
          vencimento?: string | null
        }
        Update: {
          contratos?: number | null
          id?: string
          preco_medio?: number | null
          relatorio_id?: string
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hedge_boi_vencimentos_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      hedge_fluxo_recursos: {
        Row: {
          ano: number | null
          envio: number | null
          id: string
          relatorio_id: string
          resgate: number | null
          saldo: number | null
        }
        ComputedFields: never
        Insert: {
          ano?: number | null
          envio?: number | null
          id?: string
          relatorio_id: string
          resgate?: number | null
          saldo?: number | null
        }
        Update: {
          ano?: number | null
          envio?: number | null
          id?: string
          relatorio_id?: string
          resgate?: number | null
          saldo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hedge_fluxo_recursos_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      hedge_relatorios: {
        Row: {
          arquivo_nome: string | null
          arquivo_path: string | null
          competencia: string
          id: string
          importado_em: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          competencia: string
          id?: string
          importado_em?: string
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          competencia?: string
          id?: string
          importado_em?: string
        }
        Relationships: []
      }
      hedge_resultado_mensal: {
        Row: {
          id: string
          mes: string | null
          relatorio_id: string
          resultado_boi: number | null
          resultado_milho: number | null
          resultado_soja: number | null
          resultado_total: number | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          mes?: string | null
          relatorio_id: string
          resultado_boi?: number | null
          resultado_milho?: number | null
          resultado_soja?: number | null
          resultado_total?: number | null
        }
        Update: {
          id?: string
          mes?: string | null
          relatorio_id?: string
          resultado_boi?: number | null
          resultado_milho?: number | null
          resultado_soja?: number | null
          resultado_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hedge_resultado_mensal_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "hedge_relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      importacoes: {
        Row: {
          arquivo: string
          created_at: string
          id: string
          status: string
          total_linhas: number
          total_valor: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          created_at?: string
          id?: string
          status?: string
          total_linhas?: number
          total_valor?: number
          user_id?: string
        }
        Update: {
          arquivo?: string
          created_at?: string
          id?: string
          status?: string
          total_linhas?: number
          total_valor?: number
          user_id?: string
        }
        Relationships: []
      }
      lancamentos: {
        Row: {
          codccusto: string | null
          codcoligada: string | null
          coddepartamento: string | null
          codfilial: string | null
          codtmv: string | null
          codund: string | null
          complemento: string | null
          contacontabil: string | null
          data: string
          divisao: string | null
          documento: string | null
          grupocontabil: string | null
          grupocontabil_n9: string | null
          histfaturamento: string | null
          id: number
          idpartida: string | null
          importacao_id: string | null
          nome_orcamento: string | null
          nomecoligada: string | null
          nomeconta: string | null
          nomecusto: string | null
          nomedepto: string | null
          produto: string | null
          produto_antigo: string | null
          quantidade: number | null
          saldounitario: number | null
          vcodconta: string | null
          vlcusto: number
        }
        ComputedFields: never
        Insert: {
          codccusto?: string | null
          codcoligada?: string | null
          coddepartamento?: string | null
          codfilial?: string | null
          codtmv?: string | null
          codund?: string | null
          complemento?: string | null
          contacontabil?: string | null
          data: string
          divisao?: string | null
          documento?: string | null
          grupocontabil?: string | null
          grupocontabil_n9?: string | null
          histfaturamento?: string | null
          id?: number
          idpartida?: string | null
          importacao_id?: string | null
          nome_orcamento?: string | null
          nomecoligada?: string | null
          nomeconta?: string | null
          nomecusto?: string | null
          nomedepto?: string | null
          produto?: string | null
          produto_antigo?: string | null
          quantidade?: number | null
          saldounitario?: number | null
          vcodconta?: string | null
          vlcusto?: number
        }
        Update: {
          codccusto?: string | null
          codcoligada?: string | null
          coddepartamento?: string | null
          codfilial?: string | null
          codtmv?: string | null
          codund?: string | null
          complemento?: string | null
          contacontabil?: string | null
          data?: string
          divisao?: string | null
          documento?: string | null
          grupocontabil?: string | null
          grupocontabil_n9?: string | null
          histfaturamento?: string | null
          id?: number
          idpartida?: string | null
          importacao_id?: string | null
          nome_orcamento?: string | null
          nomecoligada?: string | null
          nomeconta?: string | null
          nomecusto?: string | null
          nomedepto?: string | null
          produto?: string | null
          produto_antigo?: string | null
          quantidade?: number | null
          saldounitario?: number | null
          vcodconta?: string | null
          vlcusto?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "importacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_map: {
        Row: {
          created_at: string
          id: string
          linha_negocio: string
          produto: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          linha_negocio: string
          produto: string
        }
        Update: {
          created_at?: string
          id?: string
          linha_negocio?: string
          produto?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          nome: string | null
          status: Database["public"]["Enums"]["profile_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          nome?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nome?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
        }
        Relationships: []
      }
      rateio: {
        Row: {
          ano: number
          id: string
          linha_negocio: string
          mes: number
          percentual: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          id?: string
          linha_negocio: string
          mes: number
          percentual?: number
        }
        Update: {
          ano?: number
          id?: string
          linha_negocio?: string
          mes?: number
          percentual?: number
        }
        Relationships: []
      }
      rateio_adm: {
        Row: {
          created_at: string
          id: string
          linha_negocio: string
          percentual: number
          updated_at: string
          vigencia: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          linha_negocio: string
          percentual?: number
          updated_at?: string
          vigencia: string
        }
        Update: {
          created_at?: string
          id?: string
          linha_negocio?: string
          percentual?: number
          updated_at?: string
          vigencia?: string
        }
        Relationships: []
      }
      rateio_trib: {
        Row: {
          created_at: string
          id: string
          linha_negocio: string
          percentual: number
          updated_at: string
          vigencia: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          linha_negocio: string
          percentual?: number
          updated_at?: string
          vigencia: string
        }
        Update: {
          created_at?: string
          id?: string
          linha_negocio?: string
          percentual?: number
          updated_at?: string
          vigencia?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      balancete: {
        Args: { p_ano: number; p_mes: number }
        Returns: {
          categoria: string
          linha: string
          qtd: number
          regra: string
          safra_ano: number
          valor: number
        }[]
      }
      balancete_detalhe: {
        Args: {
          p_ano: number
          p_categoria: string
          p_linha: string
          p_mes: number
          p_safra: number
        }
        Returns: {
          complemento: string
          contacontabil: string
          data: string
          id: number
          produto: string
          vlcusto: number
        }[]
      }
      balancete_detalhe_periodo: {
        Args: {
          p_categoria: string
          p_linha: string
          p_meses: number[]
          p_safra: number
          p_safra_linha: number
        }
        Returns: {
          codund: string
          complemento: string
          contacontabil: string
          data: string
          id: number
          nomedepto: string
          produto: string
          quantidade: number
          vlcusto: number
        }[]
      }
      balancete_periodo: {
        Args: { p_meses: number[]; p_safra: number }
        Returns: {
          categoria: string
          linha: string
          qtd: number
          regra: string
          safra_ano: number
          valor: number
        }[]
      }
      bp_dre_lancamentos_detalhe: {
        Args: {
          p_ano?: number
          p_demonstrativo?: string
          p_empresa_id?: string
          p_linha?: string
          p_mes?: number
          p_secao?: string
        }
        Returns: {
          conta: string
          descricao: string
          id: number
          saldo_atual: number
        }[]
      }
      bp_dre_movimento_sem_hedge: {
        Args: {
          p_conta: string
          p_creditos: number
          p_debitos: number
          p_hedge: number
        }
        Returns: number
      }
      bp_dre_pendencias: {
        Args: { p_ano?: number; p_empresa_id?: string; p_mes?: number }
        Returns: {
          conta: string
          descricao: string
          qtd: number
          valor: number
        }[]
      }
      bp_dre_periodos: {
        Args: { p_empresa_id?: string }
        Returns: {
          ano: number
          mes: number
        }[]
      }
      bp_dre_relatorio: {
        Args: { p_ano?: number; p_empresa_id?: string; p_mes?: number }
        Returns: {
          demonstrativo: string
          linha: string
          ordem_exibicao: number
          secao: string
          valor: number
          valor_ano_anterior: number
        }[]
      }
      bp_dre_saldo_sem_filhas: {
        Args: { p_conta: string; p_importacao_id: string; p_saldo: number }
        Returns: number
      }
      cadastro_aprovado: { Args: Record<PropertyKey, never>; Returns: boolean }
      desp_adm_lancamentos: {
        Args: {
          p_ano: number
          p_contacontabil?: string
          p_mes: number
          p_nomecoligada?: string
          p_nomecusto?: string
          p_nomedepto?: string
        }
        Returns: {
          complemento: string
          contacontabil: string
          data: string
          id: number
          produto: string
          vlcusto: number
        }[]
      }
      desp_adm_serie: {
        Args: { p_ano_ref: number; p_mes_ref: number; p_meses?: number }
        Returns: {
          ano: number
          categoria: string
          contacontabil: string
          mes: number
          nomecoligada: string
          nomecusto: string
          nomedepto: string
          valor: number
        }[]
      }
      evolucao_saldo: {
        Args: Record<PropertyKey, never>
        Returns: {
          ano: number
          categoria: string
          linha: string
          mes: number
          valor: number
        }[]
      }
      fn_safra_inicio: { Args: Record<PropertyKey, never>; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      importar_estoque_bovinos: {
        Args: { p_arquivo: string; p_linhas: Json }
        Returns: number
      }
      importar_relatorio_hedge: {
        Args: {
          p_arquivo_nome: string
          p_arquivo_path: string
          p_competencia: string
          p_dados: Json
          p_substituir?: boolean
        }
        Returns: string
      }
      pendencias_contas: {
        Args: Record<PropertyKey, never>
        Returns: {
          contacontabil: string
          qtd: number
          valor: number
          vcodconta: string
        }[]
      }
      pendencias_produtos: {
        Args: Record<PropertyKey, never>
        Returns: {
          exemplo_depto: string
          produto: string
          qtd: number
          valor: number
        }[]
      }
      perf_lancamentos: {
        Args: {
          p_atividade?: string
          p_divisao?: string
          p_fim: string
          p_ini: string
          p_nomecusto?: string
          p_nomedepto?: string
          p_tipo: string
        }
        Returns: {
          codfilial: string
          codund: string
          contacontabil: string
          data: string
          divisao: string
          documento: string
          histfaturamento: string
          id: number
          idpartida: string
          nomecoligada: string
          nomecusto: string
          nomedepto: string
          produto: string
          quantidade: number
          saldounitario: number
          vcodconta: string
          vlcusto: number
        }[]
      }
      perf_rentabilidade: {
        Args: { p_fim: string; p_ini: string }
        Returns: {
          ano: number
          atividade: string
          codfilial: string
          codund: string
          divisao: string
          mes: number
          nomecoligada: string
          nomecusto: string
          nomedepto: string
          produto: string
          quantidade: number
          tipo: string
          valor: number
        }[]
      }
      rateio_adm_vigente: {
        Args: { p_ano: number; p_mes: number }
        Returns: {
          linha_negocio: string
          percentual: number
          vigencia: string
        }[]
      }
      rateio_trib_vigente: {
        Args: { p_ano: number; p_mes: number }
        Returns: {
          linha_negocio: string
          percentual: number
          vigencia: string
        }[]
      }
      resultado_financeiro: {
        Args: { p_safra_ano: number }
        Returns: {
          ano: number
          categoria: string
          mes: number
          nomeconta: string
          valor: number
        }[]
      }
      resultado_financeiro_detalhe: {
        Args: { p_categoria: string; p_nomeconta: string; p_safra_ano: number }
        Returns: {
          complemento: string
          contacontabil: string
          data: string
          id: number
          produto: string
          vlcusto: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
      profile_status: "pendente" | "aprovado" | "rejeitado"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      profile_status: ["pendente", "aprovado", "rejeitado"],
    },
  },
} as const
