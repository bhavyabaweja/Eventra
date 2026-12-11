import { InvalidCredentialsError } from './auth.errors.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import type { PasswordHasher } from './password-hasher.js';
import type { TokenIssuer } from './token-issuer.js';
import type { PublicUser, UserRecord } from './user.js';
import type { UserRepository } from './user.repository.js';

export interface AuthServiceDependencies {
  users: UserRepository;
  passwordHasher: PasswordHasher;
  tokenIssuer: TokenIssuer;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

/** Copies only the safe fields, so a password hash can never leak by accident. */
function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/** Authentication use cases. Knows nothing about HTTP. */
export class AuthService {
  constructor(private readonly dependencies: AuthServiceDependencies) {}

  /**
   * Registers a new user. Always creates a regular USER; admins come from the seed script.
   * The role is fixed here and never read from the input.
   * @throws EmailAlreadyRegisteredError if the email is taken.
   */
  async register(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await this.dependencies.passwordHasher.hash(input.password);

    const user = await this.dependencies.users.create({
      email: input.email,
      name: input.name,
      passwordHash,
      role: 'USER',
    });

    return toPublicUser(user);
  }

  /**
   * Checks the credentials and issues an access token.
   * @throws InvalidCredentialsError for a wrong password or an unknown email, identically.
   */
  async login(input: LoginInput): Promise<LoginResult> {
    const user = await this.dependencies.users.findByEmail(input.email);

    // Verify even when there is no such user (the hasher then checks a dummy hash), so an
    // unknown email takes as long as a wrong password and cannot be told apart by timing.
    const passwordMatches = await this.dependencies.passwordHasher.verify(
      input.password,
      user?.passwordHash ?? null,
    );
    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    const token = this.dependencies.tokenIssuer.issue({ id: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  }
}
