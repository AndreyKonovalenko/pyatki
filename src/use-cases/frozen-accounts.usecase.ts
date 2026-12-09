import type { FrozenAccountsClient } from "../infrastructure/frozen-accounts.client";
  
export class FrozenAccounstCase {
  constructor(
    private client: FrozenAccountsClient,
  ) {}

  async run(inn:string):Promise<Record<string, {text: string} >> {
    const data = await this.client.findByInn(inn);
    if ( data.rows.length === 0) return {[inn]: {text: 'действующих блокировок нет'}};
    return Object.fromEntries(data.rows.map(element=>[element.NOMER, {text: `Номер решения: ${element.NOMER} дата решниея: ${element.DATA} номер ФНС: ${element.IFNS}`}]));
  }
}