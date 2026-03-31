import { Injectable } from '@nestjs/common';
import { CreateAgentDto } from './dto/create-agent.dto';

@Injectable()
export class AgentsService {
  private agents = [];

  create(createAgentDto: CreateAgentDto) {
    const agent = { id: Date.now(), ...createAgentDto };
    this.agents.push(agent);
    return agent;
  }

  findAll() {
    return this.agents;
  }
}
