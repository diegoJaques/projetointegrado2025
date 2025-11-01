# PASSO 1: COMPUTAÇÃO EM NUVEM - Proposta de Escalonamento para TechMarket

## 1. ESCALONAMENTO VERTICAL VS HORIZONTAL

### 1.1 Escalonamento Vertical (Scale Up)

**Definição:**
Consiste em aumentar os recursos computacionais de um único servidor, adicionando mais CPU, RAM, armazenamento ou capacidade de rede à máquina existente.

**Características:**
- ✅ Implementação simples
- ✅ Não requer mudanças na arquitetura da aplicação
- ✅ Mant

ém a mesma quantidade de servidores
- ❌ **Limitação física**: Existe um limite máximo de recursos que uma máquina pode ter
- ❌ **Single Point of Failure (SPOF)**: Se o servidor cair, todo o sistema fica indisponível
- ❌ **Custo elevado**: Servidores de alta performance são exponencialmente mais caros
- ❌ **Downtime necessário**: Upgrade geralmente requer parada do sistema

**Exemplo Prático:**
```
Cenário Atual TechMarket:
- 1 servidor com 8 vCPUs, 16GB RAM
- Durante Black Friday: CPU chega a 100%, sistema trava

Solução Vertical:
- Upgrade para 32 vCPUs, 64GB RAM
- Problema: Caro, limitado e ainda tem SPOF
```

---

### 1.2 Escalonamento Horizontal (Scale Out)

**Definição:**
Consiste em adicionar mais servidores/instâncias ao pool de recursos, distribuindo a carga de trabalho entre múltiplas máquinas.

**Características:**
- ✅ **Escalabilidade ilimitada**: Pode-se adicionar quantos servidores forem necessários
- ✅ **Alta disponibilidade**: Se um servidor falha, outros continuam operando
- ✅ **Elasticidade**: Adiciona/remove recursos automaticamente conforme demanda
- ✅ **Custo-efetivo**: Usa servidores commodity (mais baratos)
- ✅ **Zero downtime**: Novos servidores são adicionados sem parar os existentes
- ❌ Requer arquitetura distribuída
- ❌ Complexidade no gerenciamento de sessões
- ❌ Necessita de load balancer

**Exemplo Prático:**
```
Solução Horizontal TechMarket:
- Horário normal: 2 servidores (4 vCPUs, 8GB cada)
- Durante Black Friday: Auto-scaling adiciona até 20 servidores
- Após pico: Reduz automaticamente para 2 servidores
```

---

## 2. PROPOSTA TÉCNICA DE ESCALONAMENTO HORIZONTAL PARA TECHMARKET

### 2.1 Arquitetura Proposta

```
┌─────────────────────────────────────────────────────────────────┐
│                         USUÁRIOS                                 │
│              (Pico de 500.000 acessos simultâneos)              │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    AWS ROUTE 53 (DNS)                             │
│          Roteamento geográfico com health checks                  │
└──────────────────────────┬──────────────────────────────────────┘
                           │
         ┌─────────────────┴─────────────────┐
         │                                   │
         ▼                                   ▼
┌─────────────────┐                 ┌─────────────────┐
│   REGIÃO SP     │                 │  REGIÃO RJ      │
│  (Primary)      │                 │  (Backup)       │
└────────┬────────┘                 └────────┬────────┘
         │                                   │
         ▼                                   ▼
┌─────────────────────────────┐   ┌─────────────────────────────┐
│  CloudFront CDN             │   │  CloudFront CDN             │
│  (Cache de assets estáticos)│   │  (Cache de assets estáticos)│
└──────────┬──────────────────┘   └──────────┬──────────────────┘
           │                                 │
           ▼                                 ▼
┌──────────────────────────┐      ┌──────────────────────────┐
│ Application Load Balancer│      │ Application Load Balancer│
│  (ALB - Layer 7)         │      │  (ALB - Layer 7)         │
│  Sticky Sessions         │      │  Sticky Sessions         │
└──────────┬───────────────┘      └──────────┬───────────────┘
           │                                 │
           ▼                                 ▼
┌─────────────────────────────────────────────────────────────┐
│              AUTO SCALING GROUP                              │
│  ┌──────┐ ┌──────┐ ┌──────┐      ┌──────┐                  │
│  │ EC2  │ │ EC2  │ │ EC2  │ ...  │ EC2  │                  │
│  │ App  │ │ App  │ │ App  │      │ App  │                  │
│  └──────┘ └──────┘ └──────┘      └──────┘                  │
│  Min: 2    Desired: 4    Max: 20 instâncias                 │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌──────────────────────────────────────────────────────────────┐
│                    CAMADA DE DADOS                            │
│  ┌──────────────────┐         ┌───────────────────┐          │
│  │  Amazon RDS      │         │  Amazon ElastiCache│          │
│  │  (MySQL)         │◄────────┤  (Redis)           │          │
│  │  Multi-AZ        │         │  Sessões + Cache   │          │
│  │  Read Replicas   │         └───────────────────┘          │
│  └──────────────────┘                                         │
└──────────────────────────────────────────────────────────────┘
```

---

### 2.2 Configuração de Auto Scaling

#### 2.2.1 Políticas de Escalonamento

**Configuração Mínima (Fora de pico):**
```yaml
Auto Scaling Group:
  MinSize: 2
  DesiredCapacity: 2
  MaxSize: 20
  HealthCheckType: ELB
  HealthCheckGracePeriod: 300

  Instâncias:
    InstanceType: t3.large
    vCPU: 2
    RAM: 8GB
    Network: Up to 5 Gbps
```

**Target Tracking Scaling Policy:**
```yaml
Política 1 - CPU:
  MetricType: ASGAverageCPUUtilization
  TargetValue: 70%
  Cooldown: 60 seconds

Política 2 - Requisições ALB:
  MetricType: ALBRequestCountPerTarget
  TargetValue: 1000 requests/target
  Cooldown: 60 seconds

Política 3 - Latência de Resposta:
  MetricType: TargetResponseTime
  TargetValue: 500ms
  Cooldown: 60 seconds
```

**Step Scaling (Para picos extremos):**
```yaml
Alarme CloudWatch - Alta Carga:
  Metric: CPUUtilization
  Threshold: 80%
  EvaluationPeriods: 2
  Period: 60 seconds

  Actions:
    - Se CPU 80-85%: Adicionar 2 instâncias
    - Se CPU 85-90%: Adicionar 4 instâncias
    - Se CPU > 90%: Adicionar 6 instâncias

Alarme CloudWatch - Baixa Carga:
  Metric: CPUUtilization
  Threshold: 30%
  EvaluationPeriods: 5
  Period: 300 seconds

  Actions:
    - Remover 1 instância por vez (gradualmente)
```

#### 2.2.2 Simulação Black Friday

**Cenário: Black Friday - 00h00 às 03h00**

| Horário | Requisições/seg | Instâncias | CPU Médio | Latência |
|---------|----------------|------------|-----------|----------|
| 23:50   | 500            | 2          | 45%       | 200ms    |
| 00:00   | 15.000         | 2 → 8      | 85%       | 800ms    |
| 00:05   | 25.000         | 8 → 14     | 72%       | 450ms    |
| 01:00   | 30.000         | 16         | 68%       | 380ms    |
| 02:00   | 18.000         | 16 → 10    | 58%       | 320ms    |
| 03:00   | 8.000          | 10 → 4     | 50%       | 250ms    |
| 06:00   | 1.500          | 4 → 2      | 40%       | 180ms    |

**Economia gerada:**
- Sem auto-scaling: 20 instâncias 24x7 = 14.400 horas/mês
- Com auto-scaling: ~4.000 horas/mês
- **Economia: 72% nos custos de computação**

---

### 2.3 Load Balancer Configuration

```yaml
Application Load Balancer:
  Type: application
  Scheme: internet-facing

  Listeners:
    - Port: 443
      Protocol: HTTPS
      Certificate: AWS ACM Certificate
      DefaultAction: forward to target-group

    - Port: 80
      Protocol: HTTP
      DefaultAction: redirect to 443

  TargetGroup:
    Protocol: HTTP
    Port: 8080
    HealthCheck:
      Path: /health
      Interval: 30
      Timeout: 5
      HealthyThreshold: 2
      UnhealthyThreshold: 3

    Stickiness:
      Type: lb_cookie
      Duration: 3600 # 1 hora
      CookieName: TECHMARKET_SESSION

  CrossZone: true

  Rules:
    - Path: /api/* → target-group-api
    - Path: /static/* → S3 (sem passar pelo backend)
    - Default → target-group-web
```

---

### 2.4 Estratégia de Resiliência Multi-Região

**Problema Identificado:**
"Falta de resiliência – falhas em SP afetam todo o país"

**Solução:**

```yaml
Região Primária (sa-east-1 - São Paulo):
  - 3 Availability Zones
  - Auto Scaling Group: 2-20 instâncias
  - RDS Multi-AZ: Master em AZ-1, Standby em AZ-2
  - ElastiCache: Cluster mode com replicação

Região Secundária (us-east-1 - N. Virginia):
  - Standby em modo "warm"
  - 2 instâncias mínimas sempre ativas
  - RDS Read Replica cross-region
  - Ativação automática via Route 53 health check

Route 53 Failover Policy:
  Primary:
    RecordSet: techmarket.com.br
    Type: A - Alias
    Target: ALB São Paulo
    HealthCheck: HTTPS techmarket.com.br/health
    FailoverType: PRIMARY

  Secondary:
    RecordSet: techmarket.com.br
    Type: A - Alias
    Target: ALB N. Virginia
    FailoverType: SECONDARY

  Latency-based routing: Direciona usuário para região mais próxima
```

**RTO e RPO:**
- RTO (Recovery Time Objective): < 5 minutos
- RPO (Recovery Point Objective): < 1 minuto
- SLA alcançado: 99.95% (conforme normas BACEN)

---

### 2.5 Otimização de Custos

#### Estratégia de Reserved Instances + Spot

```
Baseline (sempre ligado):
  - 2x EC2 t3.large Reserved Instances (1 ano)
  - Economia: 40% vs On-Demand
  - Custo: ~$50/mês cada = $100/mês

Escalonamento On-Demand (picos):
  - 0-10 instâncias adicionais: On-Demand
  - Custo: ~$75/mês cada (uso médio 30%)

Spot Instances (não crítico):
  - Jobs de processamento assíncrono
  - Economia: até 90%
```

**Comparação de Custos:**

| Cenário | Custo Mensal | Disponibilidade |
|---------|--------------|----------------|
| **Atual (monolítico)** | $800 | 97% |
| **20 instâncias fixas** | $1.500 | 99.5% |
| **Auto-scaling proposto** | $420 | 99.95% |

**ROI:** Economia de 47% + aumento de 3% na disponibilidade

---

### 2.6 Monitoramento e Observabilidade

```yaml
Amazon CloudWatch:
  Dashboards:
    - Real-time: Requisições, Latência, Erros 5xx
    - Custos: Gasto por hora/dia
    - Auto-scaling: Nº de instâncias ativas

  Alarms:
    - CPU > 80% por 2 minutos → Scale Out
    - Latência > 2s por 1 minuto → Alerta equipe
    - Error rate > 1% → PagerDuty
    - Custo diário > $100 → Alerta financeiro

AWS X-Ray:
  - Tracing distribuído de requisições
  - Identificação de gargalos
  - Mapa de dependências de serviços

CloudWatch Logs Insights:
  - Query logs em tempo real
  - Detecção de padrões de erro
  - Análise de performance por endpoint
```

---

## 3. PLANO DE IMPLEMENTAÇÃO

### Fase 1: Preparação (Semana 1-2)
1. ✅ Containerização da aplicação (Docker)
2. ✅ Criação de AMI (Amazon Machine Image) otimizada
3. ✅ Configuração de RDS Multi-AZ
4. ✅ Setup de ElastiCache Redis para sessões

### Fase 2: Infraestrutura (Semana 3)
1. ✅ Criação de VPC com subnets públicas/privadas
2. ✅ Configuração de Security Groups
3. ✅ Deploy de Application Load Balancer
4. ✅ Configuração de Auto Scaling Groups

### Fase 3: Testes (Semana 4)
1. ✅ Testes de carga com JMeter/Gatling
2. ✅ Simulação de falhas (Chaos Engineering)
3. ✅ Validação de escalabilidade: 0→20 instâncias
4. ✅ Teste de failover entre regiões

### Fase 4: Go-Live (Semana 5)
1. ✅ Migração gradual de tráfego (Blue/Green deployment)
2. ✅ Monitoramento intensivo 24/7
3. ✅ Ajuste fino de políticas de scaling

---

## 4. CONCLUSÃO

A migração de arquitetura monolítica com escalonamento vertical para uma arquitetura distribuída com **escalonamento horizontal** trará os seguintes benefícios para a TechMarket:

### Benefícios Quantificáveis:
- ✅ **Redução de 47% nos custos** de infraestrutura
- ✅ **Aumento de 99.95% de disponibilidade** (SLA)
- ✅ **Suporte a 500.000 usuários simultâneos** (vs 50.000 atual)
- ✅ **Latência < 500ms** mesmo em picos
- ✅ **Zero downtime** durante escalabilidade
- ✅ **Resiliência regional**: Falha em SP não afeta operação
- ✅ **Conformidade BACEN**: SLA de 99.95%

### ROI Esperado:
- **Investimento inicial**: $15.000 (setup + migração)
- **Economia anual**: $45.600 em infraestrutura
- **Receita recuperada**: $2.1M/hora x 0 horas de downtime
- **Payback**: < 4 meses

A solução proposta elimina os 10 problemas críticos identificados e posiciona a TechMarket para crescimento sustentável durante eventos de alta demanda como Black Friday.
