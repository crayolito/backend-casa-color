import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { Branch } from './entities/branch.entity';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { BranchResponseDto } from './dto/branch-response.dto';

@Injectable()
export class BranchesService {
  constructor(
    @InjectRepository(Branch)
    private readonly branches: Repository<Branch>,
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
  ): Promise<{ data: BranchResponseDto[]; meta: PaginatedMeta }> {
    const [rows, total] = await this.branches.findAndCount({
      order: { sortOrder: 'ASC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: rows.map(BranchResponseDto.fromEntity),
      meta: buildPaginatedMeta(page, limit, total),
    };
  }

  async create(dto: CreateBranchDto): Promise<BranchResponseDto> {
    const branch = this.branches.create({
      name: dto.name.trim(),
      addressLines: dto.addressLines.map((l) => l.trim()).filter(Boolean),
      phone: dto.phone.trim(),
      email: dto.email.trim(),
      hours: dto.hours.map((h) => h.trim()).filter(Boolean),
      lat: dto.lat,
      lng: dto.lng,
      imageUrl: dto.imageUrl ?? null,
      sortOrder: dto.sortOrder ?? 0,
    });
    const saved = await this.branches.save(branch);
    return BranchResponseDto.fromEntity(saved);
  }

  async update(
    id: number,
    dto: UpdateBranchDto,
  ): Promise<BranchResponseDto> {
    const branch = await this.findEntityById(id);

    if (dto.name !== undefined) branch.name = dto.name.trim();
    if (dto.addressLines !== undefined) {
      branch.addressLines = dto.addressLines.map((l) => l.trim()).filter(Boolean);
    }
    if (dto.phone !== undefined) branch.phone = dto.phone.trim();
    if (dto.email !== undefined) branch.email = dto.email.trim();
    if (dto.hours !== undefined) {
      branch.hours = dto.hours.map((h) => h.trim()).filter(Boolean);
    }
    if (dto.lat !== undefined) branch.lat = dto.lat;
    if (dto.lng !== undefined) branch.lng = dto.lng;
    if (dto.imageUrl !== undefined) branch.imageUrl = dto.imageUrl ?? null;
    if (dto.sortOrder !== undefined) branch.sortOrder = dto.sortOrder;

    const saved = await this.branches.save(branch);
    return BranchResponseDto.fromEntity(saved);
  }

  async remove(id: number): Promise<void> {
    const branch = await this.findEntityById(id);
    await this.branches.remove(branch);
  }

  private async findEntityById(id: number): Promise<Branch> {
    const branch = await this.branches.findOne({ where: { id } });
    if (!branch) {
      throw new BusinessException(
        ErrorCodes.BRANCH_NOT_FOUND,
        'Sucursal no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    return branch;
  }
}
